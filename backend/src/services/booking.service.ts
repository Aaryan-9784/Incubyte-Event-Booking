import { Prisma } from '@prisma/client';
import { logger } from '../config/logger';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { IBookingRepository } from '../repositories/booking.repository';
import { IUserRepository } from '../repositories/user.repository';
import {
  BookingWithEventRecord,
  CancelBookingResult,
  RazorpayOrderPayload,
  RazorpayPublicConfig,
  VerifyRazorpayPaymentInput,
} from '../types/booking.types';
import { ListBookingsParams, PaginatedResult } from '../types/event.types';
import { IMailer } from '../utils/mailer';
import { IPaymentGateway, RazorpayGateway } from '../utils/razorpay';

export interface BookingNotificationOptions {
  mailer?: IMailer;
  userRepository?: Pick<IUserRepository, 'findById'>;
}

export class BookingService {
  private readonly bookingRepository: IBookingRepository;
  private readonly paymentGateway: IPaymentGateway;
  private readonly mailer?: IMailer;
  private readonly userRepository?: Pick<IUserRepository, 'findById'>;

  constructor(
    bookingRepository: IBookingRepository,
    paymentGateway: IPaymentGateway = new RazorpayGateway(),
    notificationOptions?: BookingNotificationOptions,
  ) {
    this.bookingRepository = bookingRepository;
    this.paymentGateway = paymentGateway;
    this.mailer = notificationOptions?.mailer;
    this.userRepository = notificationOptions?.userRepository;
  }

  private async notifyBooking(
    kind: 'confirmation' | 'cancellation',
    userId: string,
    booking: BookingWithEventRecord,
  ): Promise<void> {
    if (!this.mailer || !this.userRepository) return;
    try {
      const user = await this.userRepository.findById(userId);
      if (!user) return;
      const payload = {
        to: user.email,
        name: user.name,
        bookingId: booking.id,
        eventName: booking.event.name,
        venue: booking.event.venue,
        eventDateTime: booking.event.eventDateTime,
        tickets: booking.tickets,
        totalPrice: booking.totalPrice,
        paymentProvider: booking.paymentProvider,
        razorpayPaymentId: booking.razorpayPaymentId,
      };
      if (kind === 'confirmation') {
        await this.mailer.sendBookingConfirmationEmail?.(payload);
      } else {
        await this.mailer.sendBookingCancellationEmail?.(payload);
      }
    } catch (error) {
      logger.error('Booking notification dispatch failed', {
        kind,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  getPaymentConfig(): RazorpayPublicConfig {
    return this.paymentGateway.getPublicConfig();
  }

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEventRecord> {
    if (!Number.isInteger(tickets) || tickets <= 0) {
      throw new ValidationError('Ticket count must be a positive whole integer');
    }

    const booking = await this.bookingRepository.bookTicketsAtomically(
      userId,
      eventId,
      tickets,
      new Date(),
    );
    void this.notifyBooking('confirmation', userId, booking);
    return booking;
  }

  async createRazorpayOrder(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<RazorpayOrderPayload> {
    if (!Number.isInteger(tickets) || tickets <= 0) {
      throw new ValidationError('Ticket count must be a positive whole integer');
    }

    const event = await this.bookingRepository.getEventBookingSnapshot(eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (event.eventDateTime <= new Date()) {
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

    const totalDecimal = new Prisma.Decimal(event.ticketPrice).mul(tickets);
    const amountInPaise = totalDecimal.mul(100).toDecimalPlaces(0).toNumber();
    if (!Number.isInteger(amountInPaise) || amountInPaise < 100) {
      throw new ValidationError(
        'Razorpay checkout requires a minimum payable total of INR 1.00; use direct reservation for free events.',
      );
    }

    const receipt = `evt_${event.eventCode.slice(0, 12)}_${String(Date.now())}`.slice(0, 40);
    const order = await this.paymentGateway.createOrder({
      amountInPaise,
      currency: 'INR',
      receipt,
      notes: {
        eventId: event.id,
        userId,
        tickets: String(tickets),
      },
    });

    const config = this.paymentGateway.getPublicConfig();
    return {
      orderId: order.id,
      amount: order.amount,
      currency: 'INR',
      keyId: config.keyId ?? '',
      eventId: event.id,
      eventName: event.name,
      tickets,
      totalPrice: totalDecimal.toFixed(2),
    };
  }

  async verifyAndBookRazorpayPayment(
    userId: string,
    eventId: string,
    input: VerifyRazorpayPaymentInput,
  ): Promise<{ booking: BookingWithEventRecord; alreadyProcessed: boolean }> {
    if (!Number.isInteger(input.tickets) || input.tickets <= 0) {
      throw new ValidationError('Ticket count must be a positive whole integer');
    }

    if (!this.paymentGateway.isEnabled()) {
      throw new ValidationError('Razorpay payment verification is not configured');
    }

    const isSignatureValid = this.paymentGateway.verifyPaymentSignature({
      orderId: input.razorpayOrderId,
      paymentId: input.razorpayPaymentId,
      signature: input.razorpaySignature,
    });

    if (!isSignatureValid) {
      throw new ValidationError('Invalid Razorpay payment signature');
    }

    const existingBooking = await this.bookingRepository.findByRazorpayPaymentId(
      input.razorpayPaymentId,
    );
    if (existingBooking) {
      if (existingBooking.userId !== userId || existingBooking.eventId !== eventId) {
        throw new ConflictError(
          'This payment ID is already associated with another booking',
          'DUPLICATE_PAYMENT_ID',
        );
      }
      return { booking: existingBooking, alreadyProcessed: true };
    }

    const booking = await this.bookingRepository.bookTicketsAtomically(
      userId,
      eventId,
      input.tickets,
      new Date(),
      {
        paymentProvider: 'RAZORPAY',
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        paymentStatus: 'PAID',
      },
    );

    void this.notifyBooking('confirmation', userId, booking);
    return { booking, alreadyProcessed: false };
  }

  async getMyBookings(
    userId: string,
    params: ListBookingsParams,
  ): Promise<PaginatedResult<BookingWithEventRecord>> {
    return this.bookingRepository.findByUserId(userId, params);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<CancelBookingResult> {
    const result = await this.bookingRepository.cancelBookingAtomically(
      bookingId,
      userId,
      new Date(),
    );
    void this.notifyBooking('cancellation', userId, result.booking);
    return result;
  }
}
