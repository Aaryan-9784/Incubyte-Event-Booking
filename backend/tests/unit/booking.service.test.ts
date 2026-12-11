import { randomUUID } from 'node:crypto';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/errors/AppError';
import { BookingService } from '../../src/services/booking.service';
import { futureIsoDate, pastIsoDate } from '../fixtures/event.fixtures';
import { InMemoryBookingRepository } from '../helpers/inMemoryBookingRepository';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';

describe('BookingService', () => {
  let eventRepository: InMemoryEventRepository;
  let bookingRepository: InMemoryBookingRepository;
  let bookingService: BookingService;
  const userA = '11111111-1111-4111-8111-111111111111';
  const userB = '22222222-2222-4222-8222-222222222222';
  let upcomingEventId: string;

  beforeEach(() => {
    eventRepository = new InMemoryEventRepository();
    bookingRepository = new InMemoryBookingRepository(eventRepository);
    bookingService = new BookingService(bookingRepository);

    upcomingEventId = randomUUID();
    eventRepository.seedEvent({
      id: upcomingEventId,
      eventCode: 'BOOK-01',
      name: 'Clean Code Live',
      description: 'Workshop on clean code and TDD.',
      venue: 'Bengaluru',
      category: 'WORKSHOP',
      eventDateTime: new Date(futureIsoDate(10)),
      ticketPrice: '500.25',
      totalSeats: 40,
      availableSeats: 40,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  describe('bookTickets', () => {
    it('books tickets, calculates decimal-exact totalPrice on backend, preserves snapshot price, and decreases seats', async () => {
      const booking = await bookingService.bookTickets(userA, upcomingEventId, 3);

      expect(booking.status).toBe('CONFIRMED');
      expect(booking.tickets).toBe(3);
      expect(booking.ticketPriceAtBooking).toBe('500.25');
      expect(booking.totalPrice).toBe('1500.75');

      const event = await eventRepository.findById(upcomingEventId);
      expect(event?.availableSeats).toBe(37);
    });

    it('rejects zero, negative, or decimal ticket counts', async () => {
      await expect(bookingService.bookTickets(userA, upcomingEventId, 0)).rejects.toThrow(
        ValidationError,
      );
      await expect(bookingService.bookTickets(userA, upcomingEventId, -2)).rejects.toThrow(
        ValidationError,
      );
      await expect(bookingService.bookTickets(userA, upcomingEventId, 1.5)).rejects.toThrow(
        ValidationError,
      );
    });

    it('rejects booking when insufficient seats remain', async () => {
      await expect(bookingService.bookTickets(userA, upcomingEventId, 41)).rejects.toThrow(
        ConflictError,
      );
      const event = await eventRepository.findById(upcomingEventId);
      expect(event?.availableSeats).toBe(40);
    });

    it('rejects booking for past events', async () => {
      const pastId = randomUUID();
      eventRepository.seedEvent({
        id: pastId,
        eventCode: 'PAST-01',
        name: 'Past Show',
        description: 'Already started.',
        venue: 'Delhi',
        category: 'CONCERT',
        eventDateTime: new Date(pastIsoDate(1)),
        ticketPrice: '200.00',
        totalSeats: 20,
        availableSeats: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(bookingService.bookTickets(userA, pastId, 2)).rejects.toThrow(ConflictError);
    });

    it('allows only one winner when two users concurrently attempt to book the last 2 seats', async () => {
      const scarceId = randomUUID();
      eventRepository.seedEvent({
        id: scarceId,
        eventCode: 'SCARCE-01',
        name: 'Last Seats Concert',
        description: 'Only 2 seats remaining.',
        venue: 'Mumbai',
        category: 'CONCERT',
        eventDateTime: new Date(futureIsoDate(5)),
        ticketPrice: '750.00',
        totalSeats: 10,
        availableSeats: 2,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const results = await Promise.allSettled([
        bookingService.bookTickets(userA, scarceId, 2),
        bookingService.bookTickets(userB, scarceId, 2),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      const event = await eventRepository.findById(scarceId);
      expect(event?.availableSeats).toBe(0);
    });
  });

  describe('getMyBookings', () => {
    it('returns only the authenticated user bookings with pagination', async () => {
      await bookingService.bookTickets(userA, upcomingEventId, 2);
      await bookingService.bookTickets(userB, upcomingEventId, 1);

      const userABookings = await bookingService.getMyBookings(userA, { page: 1, limit: 10 });
      expect(userABookings.items).toHaveLength(1);
      expect(userABookings.items[0].userId).toBe(userA);
      expect(userABookings.items[0].tickets).toBe(2);
    });
  });

  describe('cancelBooking', () => {
    it('cancels a confirmed booking, restores seats, and retains cancelled record', async () => {
      const booked = await bookingService.bookTickets(userA, upcomingEventId, 3);
      expect((await eventRepository.findById(upcomingEventId))?.availableSeats).toBe(37);

      const cancelled = await bookingService.cancelBooking(booked.id, userA);
      expect(cancelled.booking.status).toBe('CANCELLED');
      expect(cancelled.restoredSeats).toBe(3);
      expect((await eventRepository.findById(upcomingEventId))?.availableSeats).toBe(40);
    });

    it('rejects cancellation by another user with ForbiddenError', async () => {
      const booked = await bookingService.bookTickets(userA, upcomingEventId, 2);

      await expect(bookingService.cancelBooking(booked.id, userB)).rejects.toThrow(ForbiddenError);
    });

    it('rejects duplicate or concurrent cancellation attempts without restoring seats twice', async () => {
      const booked = await bookingService.bookTickets(userA, upcomingEventId, 5);

      const results = await Promise.allSettled([
        bookingService.cancelBooking(booked.id, userA),
        bookingService.cancelBooking(booked.id, userA),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
      expect((await eventRepository.findById(upcomingEventId))?.availableSeats).toBe(40);
    });

    it('throws NotFoundError for non-existent booking', async () => {
      await expect(bookingService.cancelBooking(randomUUID(), userA)).rejects.toThrow(
        NotFoundError,
      );
    });

    it('rejects cancellation after the event has started', async () => {
      const booked = await bookingService.bookTickets(userA, upcomingEventId, 2);
      const events = eventRepository.getAllInternal();
      events[0].eventDateTime = new Date(pastIsoDate(1));

      await expect(bookingService.cancelBooking(booked.id, userA)).rejects.toThrow(ConflictError);
    });
  });

  describe('Razorpay order & payment verification', () => {
    it('rejects Razorpay order creation for free events (< 1 INR)', async () => {
      const { RazorpayGateway } = await import('../../src/utils/razorpay');
      const freeEventId = randomUUID();
      eventRepository.seedEvent({
        id: freeEventId,
        eventCode: 'FREE-01',
        name: 'Community Meetup',
        description: 'Free admission meetup.',
        venue: 'Pune',
        category: 'NETWORKING',
        eventDateTime: new Date(futureIsoDate(5)),
        ticketPrice: '0.00',
        totalSeats: 20,
        availableSeats: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const gateway = new RazorpayGateway({
        keyId: 'rzp_test_1',
        keySecret: 'rzp_secret_1',
      });
      const rzpService = new BookingService(bookingRepository, gateway);

      await expect(rzpService.createRazorpayOrder(userA, freeEventId, 2)).rejects.toThrow(
        ValidationError,
      );
    });

    it('rejects payment verification when paymentId already belongs to another user', async () => {
      const { createHmac } = await import('node:crypto');
      const { RazorpayGateway } = await import('../../src/utils/razorpay');
      const keySecret = 'rzp_secret_conflict';
      const gateway = new RazorpayGateway({
        keyId: 'rzp_test_1',
        keySecret,
      });
      const rzpService = new BookingService(bookingRepository, gateway);
      const sig = createHmac('sha256', keySecret).update('order_dup_1|pay_dup_1').digest('hex');

      await rzpService.verifyAndBookRazorpayPayment(userA, upcomingEventId, {
        tickets: 1,
        razorpayOrderId: 'order_dup_1',
        razorpayPaymentId: 'pay_dup_1',
        razorpaySignature: sig,
      });

      await expect(
        rzpService.verifyAndBookRazorpayPayment(userB, upcomingEventId, {
          tickets: 1,
          razorpayOrderId: 'order_dup_1',
          razorpayPaymentId: 'pay_dup_1',
          razorpaySignature: sig,
        }),
      ).rejects.toThrow(ConflictError);
    });
  });
});
