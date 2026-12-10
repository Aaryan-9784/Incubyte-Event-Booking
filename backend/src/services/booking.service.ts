import { ValidationError } from '../errors/AppError';
import { IBookingRepository } from '../repositories/booking.repository';
import { BookingWithEventRecord, CancelBookingResult } from '../types/booking.types';
import { ListBookingsParams, PaginatedResult } from '../types/event.types';

export class BookingService {
  private readonly bookingRepository: IBookingRepository;

  constructor(bookingRepository: IBookingRepository) {
    this.bookingRepository = bookingRepository;
  }

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEventRecord> {
    if (!Number.isInteger(tickets) || tickets <= 0) {
      throw new ValidationError('Ticket count must be a positive whole integer');
    }

    return this.bookingRepository.bookTicketsAtomically(userId, eventId, tickets, new Date());
  }

  async getMyBookings(
    userId: string,
    params: ListBookingsParams,
  ): Promise<PaginatedResult<BookingWithEventRecord>> {
    return this.bookingRepository.findByUserId(userId, params);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<CancelBookingResult> {
    return this.bookingRepository.cancelBookingAtomically(bookingId, userId, new Date());
  }
}
