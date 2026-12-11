import { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import { BookingResponseDto, BookingWithEventRecord } from '../types/booking.types';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  BookTicketsBodyDto,
  ListBookingsQueryDto,
  VerifyRazorpayPaymentBodyDto,
} from '../validators/booking.validator';

function toBookingResponseDto(booking: BookingWithEventRecord): BookingResponseDto {
  return {
    bookingId: booking.id,
    ...booking,
  };
}

export class BookingController {
  private readonly bookingService: BookingService;

  constructor(bookingService: BookingService) {
    this.bookingService = bookingService;
  }

  getPaymentConfig = asyncHandler((_req: Request, res: Response): Promise<void> => {
    const config = this.bookingService.getPaymentConfig();
    sendSuccess(res, 200, config);
    return Promise.resolve();
  });

  book = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const body = req.body as BookTicketsBodyDto;
    const booking = await this.bookingService.bookTickets(req.user.id, req.params.id, body.tickets);
    sendSuccess(res, 201, toBookingResponseDto(booking), 'Tickets booked successfully');
  });

  createRazorpayOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const body = req.body as BookTicketsBodyDto;
    const order = await this.bookingService.createRazorpayOrder(
      req.user.id,
      req.params.id,
      body.tickets,
    );
    sendSuccess(res, 200, order, 'Razorpay payment order created successfully');
  });

  verifyRazorpayPayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const body = req.body as VerifyRazorpayPaymentBodyDto;
    const result = await this.bookingService.verifyAndBookRazorpayPayment(
      req.user.id,
      req.params.id,
      body,
    );
    sendSuccess(
      res,
      result.alreadyProcessed ? 200 : 201,
      toBookingResponseDto(result.booking),
      result.alreadyProcessed
        ? 'Payment already verified and booking confirmed'
        : 'Payment verified and tickets booked successfully',
    );
  });

  getMyBookings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const query = req.query as unknown as ListBookingsQueryDto;
    const result = await this.bookingService.getMyBookings(req.user.id, query);
    sendSuccess(res, 200, {
      items: result.items.map(toBookingResponseDto),
      pagination: result.pagination,
    });
  });

  cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const result = await this.bookingService.cancelBooking(req.params.id, req.user.id);
    sendSuccess(
      res,
      200,
      toBookingResponseDto(result.booking),
      'Booking cancelled and seats restored successfully',
    );
  });
}
