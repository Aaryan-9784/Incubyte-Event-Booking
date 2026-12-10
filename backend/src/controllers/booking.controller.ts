import { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import { BookingResponseDto, BookingWithEventRecord } from '../types/booking.types';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { BookTicketsBodyDto, ListBookingsQueryDto } from '../validators/booking.validator';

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

  book = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const body = req.body as BookTicketsBodyDto;
    const booking = await this.bookingService.bookTickets(req.user.id, req.params.id, body.tickets);
    sendSuccess(res, 201, toBookingResponseDto(booking), 'Tickets booked successfully');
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
