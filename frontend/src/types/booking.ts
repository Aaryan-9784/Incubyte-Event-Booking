import { EventCategory } from './event';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  availableSeats: number;
  totalSeats: number;
}

export interface BookingItem {
  id: string;
  bookingId: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  updatedAt: string;
  event: BookingEventSummary;
}
