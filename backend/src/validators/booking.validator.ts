import { z } from 'zod';

export const bookTicketsBodySchema = z
  .object({
    tickets: z
      .number({ required_error: 'Ticket count is required' })
      .int('Ticket count must be a whole integer')
      .positive('Ticket count must be at least 1')
      .max(100, 'Cannot book more than 100 tickets in a single transaction'),
  })
  .strict();

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type BookTicketsBodyDto = z.infer<typeof bookTicketsBodySchema>;
export type ListBookingsQueryDto = z.infer<typeof listBookingsQuerySchema>;
