import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { bookTicketsBodySchema, listBookingsQuerySchema } from '../validators/booking.validator';
import { uuidParamSchema } from '../validators/event.validator';

export function createBookingRouter(
  bookingController: BookingController,
  authMiddleware: AuthMiddleware,
): Router {
  const router = Router();

  router.post(
    '/events/:id/book',
    authMiddleware.authenticate,
    validateRequest({ params: uuidParamSchema, body: bookTicketsBodySchema }),
    bookingController.book,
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
