import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types/event.types';

const priceSchema = z
  .union([z.number(), z.string()])
  .transform((val) => (typeof val === 'number' ? val.toString() : val.trim()))
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
    message: 'Ticket price must be a non-negative number with at most 2 decimal places',
  });

const eventCodeSchema = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .min(3, 'Event code must be at least 3 characters')
  .max(50, 'Event code must not exceed 50 characters')
  .regex(
    /^[A-Za-z0-9_-]+$/,
    'Event code can only contain letters, numbers, hyphens, and underscores',
  );

const isoDateTimeSchema = z
  .string({ required_error: 'Event date/time is required' })
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid ISO-8601 date/time format',
  });

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource ID format'),
});

export const createEventBodySchema = z
  .object({
    eventCode: eventCodeSchema,
    name: z
      .string({ required_error: 'Event name is required' })
      .trim()
      .min(3, 'Event name must be at least 3 characters')
      .max(200, 'Event name must not exceed 200 characters'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must not exceed 5000 characters'),
    venue: z
      .string({ required_error: 'Venue is required' })
      .trim()
      .min(2, 'Venue must be at least 2 characters')
      .max(200, 'Venue must not exceed 200 characters'),
    category: z.enum(EVENT_CATEGORIES, {
      errorMap: () => ({ message: 'Invalid event category' }),
    }),
    eventDateTime: isoDateTimeSchema,
    ticketPrice: priceSchema,
    totalSeats: z
      .number({ required_error: 'Total seats is required' })
      .int('Total seats must be a whole integer')
      .positive('Total seats must be greater than zero')
      .max(1000000, 'Total seats exceeds maximum allowed limit'),
  })
  .strict();

export const updateEventBodySchema = z
  .object({
    eventCode: eventCodeSchema.optional(),
    name: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    eventDateTime: isoDateTimeSchema.optional(),
    ticketPrice: priceSchema.optional(),
    totalSeats: z.number().int().positive().max(1000000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsBodySchema = z
  .object({
    seats: z
      .number({ required_error: 'Seat count is required' })
      .int('Seat count must be a whole integer')
      .positive('Seat count must be greater than zero')
      .max(100000, 'Cannot add more than 100,000 seats in a single operation'),
  })
  .strict();

const paginationBaseSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  sortBy: z.enum(['eventDateTime', 'ticketPrice', 'name', 'createdAt']).default('eventDateTime'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export const listEventsQuerySchema = paginationBaseSchema;

export const searchEventsQuerySchema = paginationBaseSchema.extend({
  name: z.string().trim().min(1).max(200).optional(),
  venue: z.string().trim().min(1).max(200).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  fromDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid fromDate' })
    .optional(),
  toDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid toDate' })
    .optional(),
  minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
  maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  includePast: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export type CreateEventBodyDto = z.infer<typeof createEventBodySchema>;
export type UpdateEventBodyDto = z.infer<typeof updateEventBodySchema>;
export type AddSeatsBodyDto = z.infer<typeof addSeatsBodySchema>;
export type ListEventsQueryDto = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQueryDto = z.infer<typeof searchEventsQuerySchema>;
