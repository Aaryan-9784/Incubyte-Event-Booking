import { EventCategory, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError';
import {
  BookingEventSnapshot,
  BookingPaymentMetadata,
  BookingStatus,
  BookingWithEventRecord,
  CancelBookingResult,
} from '../types/booking.types';
import { ListBookingsParams, PaginatedResult } from '../types/event.types';

export interface IBookingRepository {
  getEventBookingSnapshot(eventId: string): Promise<BookingEventSnapshot | null>;
  findByRazorpayPaymentId(razorpayPaymentId: string): Promise<BookingWithEventRecord | null>;
  bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
    payment?: BookingPaymentMetadata,
  ): Promise<BookingWithEventRecord>;
  findByUserId(
    userId: string,
    params: ListBookingsParams,
  ): Promise<PaginatedResult<BookingWithEventRecord>>;
  cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<CancelBookingResult>;
}

interface UpdatedEventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  event_date_time: Date;
  ticket_price: Prisma.Decimal;
  available_seats: number;
  total_seats: number;
}

interface CancelledBookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  ticket_price_at_booking: Prisma.Decimal;
  total_price: Prisma.Decimal;
  status: BookingStatus;
  payment_provider: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  payment_status: string;
  booked_at: Date;
  updated_at: Date;
}

const DEFAULT_PAYMENT_METADATA: BookingPaymentMetadata = {
  paymentProvider: 'DIRECT',
  razorpayOrderId: null,
  razorpayPaymentId: null,
  paymentStatus: 'CONFIRMED',
};

const INTERACTIVE_TX_OPTIONS = {
  maxWait: 10000,
  timeout: 15000,
};

export class PrismaBookingRepository implements IBookingRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async getEventBookingSnapshot(eventId: string): Promise<BookingEventSnapshot | null> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        eventCode: true,
        name: true,
        venue: true,
        category: true,
        eventDateTime: true,
        ticketPrice: true,
        availableSeats: true,
        totalSeats: true,
      },
    });

    if (!event) {
      return null;
    }

    return {
      ...event,
      ticketPrice: event.ticketPrice.toFixed(2),
    };
  }

  async findByRazorpayPaymentId(razorpayPaymentId: string): Promise<BookingWithEventRecord | null> {
    const row = await this.prisma.booking.findUnique({
      where: { razorpayPaymentId },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            eventDateTime: true,
            availableSeats: true,
            totalSeats: true,
          },
        },
      },
    });

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      userId: row.userId,
      eventId: row.eventId,
      tickets: row.tickets,
      ticketPriceAtBooking: row.ticketPriceAtBooking.toFixed(2),
      totalPrice: row.totalPrice.toFixed(2),
      status: row.status,
      paymentProvider: row.paymentProvider,
      razorpayOrderId: row.razorpayOrderId,
      razorpayPaymentId: row.razorpayPaymentId,
      paymentStatus: row.paymentStatus,
      bookedAt: row.bookedAt,
      updatedAt: row.updatedAt,
      event: row.event,
    };
  }

  async bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
    payment: BookingPaymentMetadata = DEFAULT_PAYMENT_METADATA,
  ): Promise<BookingWithEventRecord> {
    return this.prisma.$transaction(async (tx) => {
      const updatedEvents = await tx.$queryRaw<UpdatedEventRow[]>`
        UPDATE events
        SET available_seats = available_seats - ${tickets},
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${eventId}::uuid
          AND available_seats >= ${tickets}
          AND event_date_time > ${now}
        RETURNING id, event_code, name, venue, category, event_date_time, ticket_price, available_seats, total_seats
      `;

      if (updatedEvents.length === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
        }
        if (event.eventDateTime <= now) {
          throw new ConflictError(
            'Cannot book tickets for an event that has already started',
            'EVENT_ALREADY_STARTED',
          );
        }
        throw new ConflictError(
          `Insufficient seats available (remaining: ${String(event.availableSeats)})`,
          'INSUFFICIENT_SEATS',
        );
      }

      const eventRow = updatedEvents[0];
      const unitPrice = new Prisma.Decimal(eventRow.ticket_price);
      const totalPrice = unitPrice.mul(tickets);

      const created = await tx.booking.create({
        data: {
          userId,
          eventId: eventRow.id,
          tickets,
          ticketPriceAtBooking: unitPrice,
          totalPrice,
          status: 'CONFIRMED',
          paymentProvider: payment.paymentProvider,
          razorpayOrderId: payment.razorpayOrderId,
          razorpayPaymentId: payment.razorpayPaymentId,
          paymentStatus: payment.paymentStatus,
        },
      });

      return {
        id: created.id,
        userId: created.userId,
        eventId: created.eventId,
        tickets: created.tickets,
        ticketPriceAtBooking: created.ticketPriceAtBooking.toFixed(2),
        totalPrice: created.totalPrice.toFixed(2),
        status: created.status,
        paymentProvider: created.paymentProvider,
        razorpayOrderId: created.razorpayOrderId,
        razorpayPaymentId: created.razorpayPaymentId,
        paymentStatus: created.paymentStatus,
        bookedAt: created.bookedAt,
        updatedAt: created.updatedAt,
        event: {
          id: eventRow.id,
          eventCode: eventRow.event_code,
          name: eventRow.name,
          venue: eventRow.venue,
          category: eventRow.category,
          eventDateTime: eventRow.event_date_time,
          availableSeats: eventRow.available_seats,
          totalSeats: eventRow.total_seats,
        },
      };
    }, INTERACTIVE_TX_OPTIONS);
  }

  async findByUserId(
    userId: string,
    params: ListBookingsParams,
  ): Promise<PaginatedResult<BookingWithEventRecord>> {
    const where = { userId };

    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        orderBy: { bookedAt: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        include: {
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              venue: true,
              category: true,
              eventDateTime: true,
              availableSeats: true,
              totalSeats: true,
            },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));

    return {
      items: rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        eventId: row.eventId,
        tickets: row.tickets,
        ticketPriceAtBooking: row.ticketPriceAtBooking.toFixed(2),
        totalPrice: row.totalPrice.toFixed(2),
        status: row.status,
        paymentProvider: row.paymentProvider,
        razorpayOrderId: row.razorpayOrderId,
        razorpayPaymentId: row.razorpayPaymentId,
        paymentStatus: row.paymentStatus,
        bookedAt: row.bookedAt,
        updatedAt: row.updatedAt,
        event: row.event,
      })),
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems,
        totalPages,
        hasNextPage: params.page < totalPages && totalItems > 0,
        hasPreviousPage: params.page > 1,
      },
    };
  }

  async cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<CancelBookingResult> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!existing) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (existing.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings', 'FORBIDDEN');
      }

      if (existing.status === 'CANCELLED') {
        throw new ConflictError('Booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
      }

      if (existing.event.eventDateTime <= now) {
        throw new ConflictError(
          'Cannot cancel booking after the event has started',
          'EVENT_ALREADY_STARTED',
        );
      }

      // Atomic conditional transition guards against concurrent double-cancellation
      const cancelledRows = await tx.$queryRaw<CancelledBookingRow[]>`
        UPDATE bookings
        SET status = 'CANCELLED'::"BookingStatus",
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${bookingId}::uuid
          AND user_id = ${userId}::uuid
          AND status = 'CONFIRMED'::"BookingStatus"
        RETURNING id, user_id, event_id, tickets, ticket_price_at_booking, total_price, status, payment_provider, razorpay_order_id, razorpay_payment_id, payment_status, booked_at, updated_at
      `;

      if (cancelledRows.length === 0) {
        throw new ConflictError('Booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
      }

      const restoredEvent = await tx.event.update({
        where: { id: existing.eventId },
        data: { availableSeats: { increment: existing.tickets } },
      });

      const cancelledRow = cancelledRows[0];

      return {
        booking: {
          id: cancelledRow.id,
          userId: cancelledRow.user_id,
          eventId: cancelledRow.event_id,
          tickets: cancelledRow.tickets,
          ticketPriceAtBooking: new Prisma.Decimal(cancelledRow.ticket_price_at_booking).toFixed(2),
          totalPrice: new Prisma.Decimal(cancelledRow.total_price).toFixed(2),
          status: cancelledRow.status,
          paymentProvider: cancelledRow.payment_provider,
          razorpayOrderId: cancelledRow.razorpay_order_id,
          razorpayPaymentId: cancelledRow.razorpay_payment_id,
          paymentStatus: cancelledRow.payment_status,
          bookedAt: cancelledRow.booked_at,
          updatedAt: cancelledRow.updated_at,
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
        restoredSeats: existing.tickets,
      };
    }, INTERACTIVE_TX_OPTIONS);
  }
}
