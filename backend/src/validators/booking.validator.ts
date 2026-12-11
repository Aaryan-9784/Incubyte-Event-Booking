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

export const verifyRazorpayPaymentBodySchema = z
  .object({
    tickets: z
      .number({ required_error: 'Ticket count is required' })
      .int('Ticket count must be a whole integer')
      .positive('Ticket count must be at least 1')
      .max(100, 'Cannot book more than 100 tickets in a single transaction'),
    razorpayOrderId: z.string().trim().min(1, 'Razorpay order ID is required').max(64),
    razorpayPaymentId: z.string().trim().min(1, 'Razorpay payment ID is required').max(64),
    razorpaySignature: z.string().trim().min(1, 'Razorpay signature is required').max(256),
  })
  .strict();

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type BookTicketsBodyDto = z.infer<typeof bookTicketsBodySchema>;
export type VerifyRazorpayPaymentBodyDto = z.infer<typeof verifyRazorpayPaymentBodySchema>;
export type ListBookingsQueryDto = z.infer<typeof listBookingsQuerySchema>;
