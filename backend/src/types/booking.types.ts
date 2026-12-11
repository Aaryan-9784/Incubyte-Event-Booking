import { EventCategory } from './event.types';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingPaymentMetadata {
  paymentProvider: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paymentStatus: string;
}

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

export interface BookingEventSnapshot extends BookingEventSummary {
  ticketPrice: string;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  paymentProvider: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paymentStatus: string;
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

export interface RazorpayPublicConfig {
  enabled: boolean;
  provider: 'RAZORPAY';
  keyId: string | null;
  currency: 'INR';
}

export interface RazorpayOrderPayload {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string;
  eventId: string;
  eventName: string;
  tickets: number;
  totalPrice: string;
}

export interface VerifyRazorpayPaymentInput {
  tickets: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}
