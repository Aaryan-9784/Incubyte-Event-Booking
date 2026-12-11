import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth/authService';
import { bookingService } from '../services/bookings/bookingService';
import { eventService } from '../services/events/eventService';
import { BookingItem } from '../types/booking';
import { MOCK_USER, makeFutureEvent, renderWithProviders } from './testUtils';

describe('User Event Discovery, Booking & My Bookings Flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete window.Razorpay;
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_USER,
      csrfToken: 'csrf-user',
    });
    vi.spyOn(bookingService, 'getPaymentConfig').mockResolvedValue({
      enabled: false,
      provider: 'RAZORPAY',
      keyId: null,
      currency: 'INR',
    });
  });

  it('filters events via search API and disables booking on sold-out events', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [
        makeFutureEvent({ id: 'e-1', name: 'Open Workshop', availableSeats: 10 }),
        makeFutureEvent({ id: 'e-2', name: 'Full Concert', availableSeats: 0 }),
      ],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const searchSpy = vi.spyOn(eventService, 'search').mockResolvedValue({
      items: [makeFutureEvent({ id: 'e-1', name: 'Open Workshop', availableSeats: 10 })],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/events'] });

    expect(await screen.findByText('Open Workshop')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sold Out/i })).toBeDisabled();

    await user.type(screen.getByLabelText(/Search event/i), 'Workshop');

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalled();
    });
  });

  it('supports sorting events by date, price, and name in ascending or descending order', async () => {
    const user = userEvent.setup();
    const listSpy = vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/events'] });

    await screen.findByText('Craftsmanship Conference 2027');

    const sortSelect = screen.getByLabelText(/Sort by/i);
    await user.selectOptions(sortSelect, 'ticketPrice:desc');

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(1, 9, 'ticketPrice', 'desc');
    });

    await user.selectOptions(sortSelect, 'name:asc');
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(1, 9, 'name', 'asc');
    });
  });

  it('calculates display total and confirms booking on Event Detail page', async () => {
    const user = userEvent.setup();
    const event = makeFutureEvent({ ticketPrice: '500.00', availableSeats: 5 });
    vi.spyOn(eventService, 'getById').mockResolvedValue(event);
    const bookSpy = vi.spyOn(bookingService, 'bookTickets').mockResolvedValue({
      id: 'b-1',
      bookingId: 'b-1',
      userId: MOCK_USER.id,
      eventId: event.id,
      tickets: 2,
      ticketPriceAtBooking: '500.00',
      totalPrice: '1000.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: {
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        eventDateTime: event.eventDateTime,
        availableSeats: 3,
        totalSeats: event.totalSeats,
      },
    });

    renderWithProviders(undefined, { initialEntries: [`/events/${event.id}`] });

    await screen.findByRole('heading', { name: event.name });
    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));
    expect(screen.getByText(/1,000\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith(event.id, 2);
    });
    expect(await screen.findByText(/View in My Bookings/i)).toBeInTheDocument();
  });

  it('requires confirmation dialog before cancelling a booking on My Bookings', async () => {
    const user = userEvent.setup();
    const event = makeFutureEvent();
    const booking: BookingItem = {
      id: 'b-99',
      bookingId: 'b-99',
      userId: MOCK_USER.id,
      eventId: event.id,
      tickets: 3,
      ticketPriceAtBooking: '500.00',
      totalPrice: '1500.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: {
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        eventDateTime: event.eventDateTime,
        availableSeats: 22,
        totalSeats: event.totalSeats,
      },
    };

    vi.spyOn(bookingService, 'getMyBookings').mockResolvedValue({
      items: [booking],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const cancelSpy = vi.spyOn(bookingService, 'cancelBooking').mockResolvedValue({
      ...booking,
      status: 'CANCELLED',
    });

    renderWithProviders(undefined, { initialEntries: ['/my-bookings'] });

    await screen.findByText(event.name);
    await user.click(screen.getByRole('button', { name: /Cancel Booking/i }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Yes, Cancel Booking/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith('b-99');
    });
  });

  it('displays error retry and empty state cleanly on Events Dashboard', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventService, 'listUpcoming')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        items: [],
        pagination: {
          page: 1,
          limit: 9,
          totalItems: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });

    renderWithProviders(undefined, { initialEntries: ['/events'] });

    expect(await screen.findByText(/Could not load events/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Try Again/i }));

    expect(await screen.findByText(/No matching upcoming events/i)).toBeInTheDocument();
  });

  it('completes Razorpay checkout order creation and signature verification when Razorpay is enabled', async () => {
    const user = userEvent.setup();
    const event = makeFutureEvent({ id: 'e-rzp-1', ticketPrice: '500.00', availableSeats: 6 });

    vi.spyOn(eventService, 'getById').mockResolvedValue(event);
    vi.spyOn(bookingService, 'getPaymentConfig').mockResolvedValue({
      enabled: true,
      provider: 'RAZORPAY',
      keyId: 'rzp_test_unit_key',
      currency: 'INR',
    });

    const createOrderSpy = vi.spyOn(bookingService, 'createRazorpayOrder').mockResolvedValue({
      orderId: 'order_unit_123',
      amount: 100000,
      currency: 'INR',
      keyId: 'rzp_test_unit_key',
      eventId: event.id,
      eventName: event.name,
      tickets: 2,
      totalPrice: '1000.00',
    });

    const verifySpy = vi.spyOn(bookingService, 'verifyRazorpayPayment').mockResolvedValue({
      id: 'b-rzp-1',
      bookingId: 'b-rzp-1',
      userId: MOCK_USER.id,
      eventId: event.id,
      tickets: 2,
      ticketPriceAtBooking: '500.00',
      totalPrice: '1000.00',
      status: 'CONFIRMED',
      paymentProvider: 'RAZORPAY',
      razorpayOrderId: 'order_unit_123',
      razorpayPaymentId: 'pay_unit_456',
      paymentStatus: 'PAID',
      bookedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: {
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        eventDateTime: event.eventDateTime,
        availableSeats: 4,
        totalSeats: event.totalSeats,
      },
    });

    const openSpy = vi.fn();
    let capturedHandler:
      | ((res: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => void)
      | undefined;

    window.Razorpay = class MockRazorpay {
      constructor(options: {
        handler: (res: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => void;
      }) {
        capturedHandler = options.handler;
      }
      open() {
        openSpy();
        capturedHandler?.({
          razorpay_order_id: 'order_unit_123',
          razorpay_payment_id: 'pay_unit_456',
          razorpay_signature: 'sig_unit_789',
        });
      }
    };

    renderWithProviders(undefined, { initialEntries: [`/events/${event.id}`] });

    await screen.findByRole('heading', { name: event.name });
    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));

    const payButton = await screen.findByRole('button', { name: /Pay with Razorpay/i });
    await user.click(payButton);

    await waitFor(() => {
      expect(createOrderSpy).toHaveBeenCalledWith(event.id, 2);
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(verifySpy).toHaveBeenCalledWith(event.id, {
        tickets: 2,
        razorpayOrderId: 'order_unit_123',
        razorpayPaymentId: 'pay_unit_456',
        razorpaySignature: 'sig_unit_789',
      });
    });

    expect(await screen.findByText(/pay_unit_456/i)).toBeInTheDocument();
  });
});
