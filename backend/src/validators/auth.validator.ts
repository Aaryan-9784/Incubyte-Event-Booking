import { z } from 'zod';

export const registerBodySchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(120, 'Name must not exceed 120 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address')
      .max(255, 'Email must not exceed 255 characters'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must not exceed 72 characters'),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Invalid email address'),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  })
  .strict();

export const forgotPasswordBodySchema = z
  .object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address')
      .max(255, 'Email must not exceed 255 characters'),
  })
  .strict();

export const resetPasswordBodySchema = z
  .object({
    token: z
      .string({ required_error: 'Reset token is required' })
      .trim()
      .min(16, 'Invalid reset token')
      .max(256, 'Invalid reset token'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must not exceed 72 characters'),
  })
  .strict();

export type RegisterBodyDto = z.infer<typeof registerBodySchema>;
export type LoginBodyDto = z.infer<typeof loginBodySchema>;
export type ForgotPasswordBodyDto = z.infer<typeof forgotPasswordBodySchema>;
export type ResetPasswordBodyDto = z.infer<typeof resetPasswordBodySchema>;
