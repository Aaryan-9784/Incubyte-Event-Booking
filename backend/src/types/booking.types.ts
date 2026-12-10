import { EventCategory } from './event.types';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDateTime: Date;
  availableSeats: number;
  totalSeats: number;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  updatedAt: Date;
}

export interface BookingWithEventRecord extends BookingRecord {
  event: BookingEventSummary;
}

export interface BookingResponseDto extends BookingWithEventRecord {
  bookingId: string;
}

export interface CancelBookingResult {
  booking: BookingWithEventRecord;
  restoredSeats: number;
}
