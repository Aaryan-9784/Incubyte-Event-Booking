import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types/event';

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(3, 'Event code must be at least 3 characters')
    .max(50, 'Event code must not exceed 50 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Only letters, numbers, hyphens, and underscores allowed'),
  name: z
    .string()
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(200, 'Event name must not exceed 200 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must not exceed 5000 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must not exceed 200 characters'),
  category: z.enum(EVENT_CATEGORIES),
  eventDateTime: z
    .string()
    .min(1, 'Event date & time is required')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date/time'),
  ticketPrice: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a non-negative price (up to 2 decimal places)'),
  totalSeats: z.coerce
    .number()
    .int('Total seats must be a whole number')
    .positive('Total seats must be greater than 0')
    .max(1000000, 'Total seats exceeds limit'),
});

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number()
    .int('Seats must be a whole number')
    .positive('Must add at least 1 seat')
    .max(100000, 'Cannot add more than 100,000 seats at once'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AddSeatsFormValues = z.infer<typeof addSeatsSchema>;
