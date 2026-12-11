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
  paymentProvider?: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  paymentStatus?: string;
  bookedAt: string;
  updatedAt: string;
  event: BookingEventSummary;
}

export interface RazorpayPublicConfig {
  enabled: boolean;
  provider: 'RAZORPAY';
  keyId: string | null;
  currency: 'INR';
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string;
  eventId: string;
  eventName: string;
  tickets: number;
  totalPrice: string;
}

export interface VerifyRazorpayPaymentPayload {
  tickets: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}
