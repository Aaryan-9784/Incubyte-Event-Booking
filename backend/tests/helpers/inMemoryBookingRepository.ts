import { randomUUID } from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError } from '../../src/errors/AppError';
import { IBookingRepository } from '../../src/repositories/booking.repository';
import {
  BookingEventSnapshot,
  BookingPaymentMetadata,
  BookingRecord,
  BookingWithEventRecord,
  CancelBookingResult,
} from '../../src/types/booking.types';
import { ListBookingsParams, PaginatedResult } from '../../src/types/event.types';
import { InMemoryEventRepository } from './inMemoryEventRepository';

const DEFAULT_PAYMENT_METADATA: BookingPaymentMetadata = {
  paymentProvider: 'DIRECT',
  razorpayOrderId: null,
  razorpayPaymentId: null,
  paymentStatus: 'CONFIRMED',
};

function multiplyPrice(unitPrice: string, tickets: number): string {
  const cents = Math.round(Number(unitPrice) * 100);
  return ((cents * tickets) / 100).toFixed(2);
}

export class InMemoryBookingRepository implements IBookingRepository {
  private bookings: BookingRecord[] = [];
  private readonly eventRepository: InMemoryEventRepository;

  constructor(eventRepository: InMemoryEventRepository) {
    this.eventRepository = eventRepository;
  }

  getEventBookingSnapshot(eventId: string): Promise<BookingEventSnapshot | null> {
    const ev = this.eventRepository.getAllInternal().find((item) => item.id === eventId);
    if (!ev) {
      return Promise.resolve(null);
    }

    return Promise.resolve({
      id: ev.id,
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      eventDateTime: ev.eventDateTime,
      ticketPrice: ev.ticketPrice,
      availableSeats: ev.availableSeats,
      totalSeats: ev.totalSeats,
    });
  }

  findByRazorpayPaymentId(razorpayPaymentId: string): Promise<BookingWithEventRecord | null> {
    const found = this.bookings.find((b) => b.razorpayPaymentId === razorpayPaymentId);
    if (!found) {
      return Promise.resolve(null);
    }
    const ev = this.eventRepository.getAllInternal().find((item) => item.id === found.eventId);
    if (!ev) {
      return Promise.resolve(null);
    }

    return Promise.resolve({
      ...found,
      event: {
        id: ev.id,
        eventCode: ev.eventCode,
        name: ev.name,
        venue: ev.venue,
        category: ev.category,
        eventDateTime: ev.eventDateTime,
        availableSeats: ev.availableSeats,
        totalSeats: ev.totalSeats,
      },
    });
  }

  bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
    payment: BookingPaymentMetadata = DEFAULT_PAYMENT_METADATA,
  ): Promise<BookingWithEventRecord> {
    const events = this.eventRepository.getAllInternal();
    const index = events.findIndex((e) => e.id === eventId);
    if (index === -1) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const event = events[index];
    if (event.eventDateTime <= now) {
      throw new ConflictError(
        'Cannot book tickets for an event that has already started',
        'EVENT_ALREADY_STARTED',
      );
    }

    if (event.availableSeats < tickets) {
      throw new ConflictError(
        `Insufficient seats available (remaining: ${String(event.availableSeats)})`,
        'INSUFFICIENT_SEATS',
      );
    }

    // Synchronous atomic update in single-threaded JS simulates PostgreSQL row lock
    const updatedEvent = {
      ...event,
      availableSeats: event.availableSeats - tickets,
      updatedAt: new Date(),
    };
    events[index] = updatedEvent;

    const totalPrice = multiplyPrice(updatedEvent.ticketPrice, tickets);
    const created: BookingRecord = {
      id: randomUUID(),
      userId,
      eventId,
      tickets,
      ticketPriceAtBooking: updatedEvent.ticketPrice,
      totalPrice,
      status: 'CONFIRMED',
      paymentProvider: payment.paymentProvider,
      razorpayOrderId: payment.razorpayOrderId,
      razorpayPaymentId: payment.razorpayPaymentId,
      paymentStatus: payment.paymentStatus,
      bookedAt: new Date(),
      updatedAt: new Date(),
    };
    this.bookings.push(created);

    const confirmedCount = this.bookings.filter(
      (b) => b.eventId === eventId && b.status === 'CONFIRMED',
    ).length;
    this.eventRepository.setBookingCounts(
      eventId,
      this.bookings.filter((b) => b.eventId === eventId).length,
      confirmedCount,
    );

    return Promise.resolve({
      ...created,
      event: {
        id: updatedEvent.id,
        eventCode: updatedEvent.eventCode,
        name: updatedEvent.name,
        venue: updatedEvent.venue,
        category: updatedEvent.category,
        eventDateTime: updatedEvent.eventDateTime,
        availableSeats: updatedEvent.availableSeats,
        totalSeats: updatedEvent.totalSeats,
      },
    });
  }

  findByUserId(
    userId: string,
    params: ListBookingsParams,
  ): Promise<PaginatedResult<BookingWithEventRecord>> {
    const events = this.eventRepository.getAllInternal();
    const userBookings = this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    const totalItems = userBookings.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));
    const offset = (params.page - 1) * params.limit;
    const slice = userBookings.slice(offset, offset + params.limit);

    const items: BookingWithEventRecord[] = slice.map((b) => {
      const ev = events.find((e) => e.id === b.eventId);
      if (!ev) {
        throw new Error(`Missing event ${b.eventId}`);
      }
      return {
        ...b,
        event: {
          id: ev.id,
          eventCode: ev.eventCode,
          name: ev.name,
          venue: ev.venue,
          category: ev.category,
          eventDateTime: ev.eventDateTime,
          availableSeats: ev.availableSeats,
          totalSeats: ev.totalSeats,
        },
      };
    });

    return Promise.resolve({
      items,
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems,
        totalPages,
        hasNextPage: params.page < totalPages && totalItems > 0,
        hasPreviousPage: params.page > 1,
      },
    });
  }

  cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<CancelBookingResult> {
    const bookingIdx = this.bookings.findIndex((b) => b.id === bookingId);
    if (bookingIdx === -1) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }

    const booking = this.bookings[bookingIdx];
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings', 'FORBIDDEN');
    }

    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
    }

    const events = this.eventRepository.getAllInternal();
    const eventIdx = events.findIndex((e) => e.id === booking.eventId);
    if (eventIdx === -1) {
      throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
    }

    const event = events[eventIdx];
    if (event.eventDateTime <= now) {
      throw new ConflictError(
        'Cannot cancel booking after the event has started',
        'EVENT_ALREADY_STARTED',
      );
    }

    const cancelled: BookingRecord = {
      ...booking,
      status: 'CANCELLED',
      updatedAt: new Date(),
    };
    this.bookings[bookingIdx] = cancelled;

    const restoredEvent = {
      ...event,
      availableSeats: event.availableSeats + booking.tickets,
      updatedAt: new Date(),
    };
    events[eventIdx] = restoredEvent;

    const confirmedCount = this.bookings.filter(
      (b) => b.eventId === event.id && b.status === 'CONFIRMED',
    ).length;
    this.eventRepository.setBookingCounts(
      event.id,
      this.bookings.filter((b) => b.eventId === event.id).length,
      confirmedCount,
    );

    return Promise.resolve({
      booking: {
        ...cancelled,
        event: {
          id: restoredEvent.id,
          eventCode: restoredEvent.eventCode,
          name: restoredEvent.name,
          venue: restoredEvent.venue,
          category: restoredEvent.category,
          eventDateTime: restoredEvent.eventDateTime,
          availableSeats: restoredEvent.availableSeats,
          totalSeats: restoredEvent.totalSeats,
        },
      },
      restoredSeats: booking.tickets,
    });
  }
}
