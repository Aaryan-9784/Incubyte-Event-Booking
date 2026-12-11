import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import {
  bookTicketsBodySchema,
  listBookingsQuerySchema,
  verifyRazorpayPaymentBodySchema,
} from '../validators/booking.validator';
import { uuidParamSchema } from '../validators/event.validator';

export function createBookingRouter(
  bookingController: BookingController,
  authMiddleware: AuthMiddleware,
): Router {
  const router = Router();

  router.get('/payments/razorpay/config', bookingController.getPaymentConfig);

  router.post(
    '/events/:id/book',
    authMiddleware.authenticate,
    validateRequest({ params: uuidParamSchema, body: bookTicketsBodySchema }),
    bookingController.book,
  );

  router.post(
    '/events/:id/book/razorpay-order',
    authMiddleware.authenticate,
    validateRequest({ params: uuidParamSchema, body: bookTicketsBodySchema }),
    bookingController.createRazorpayOrder,
  );

  router.post(
    '/events/:id/book/razorpay-verify',
    authMiddleware.authenticate,
    validateRequest({ params: uuidParamSchema, body: verifyRazorpayPaymentBodySchema }),
    bookingController.verifyRazorpayPayment,
  );

  router.get(
    '/bookings/me',
    authMiddleware.authenticate,
    validateRequest({ query: listBookingsQuerySchema }),
    bookingController.getMyBookings,
  );

  router.post(
    '/bookings/:id/cancel',
    authMiddleware.authenticate,
    validateRequest({ params: uuidParamSchema }),
    bookingController.cancel,
  );

  return router;
}
