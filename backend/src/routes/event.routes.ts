import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import {
  addSeatsBodySchema,
  createEventBodySchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventBodySchema,
  uuidParamSchema,
} from '../validators/event.validator';

export function createEventRouter(
  eventController: EventController,
  authMiddleware: AuthMiddleware,
): Router {
  const router = Router();

  router.get('/', validateRequest({ query: listEventsQuerySchema }), eventController.listUpcoming);
  router.get(
    '/search',
    validateRequest({ query: searchEventsQuerySchema }),
    eventController.search,
  );
  router.get(
    '/admin/stats',
    authMiddleware.authenticate,
    authMiddleware.authorizeRoles('ADMIN'),
    eventController.adminStats,
  );
  router.get('/:id', validateRequest({ params: uuidParamSchema }), eventController.getById);

  router.post(
    '/',
    authMiddleware.authenticate,
    authMiddleware.authorizeRoles('ADMIN'),
    validateRequest({ body: createEventBodySchema }),
    eventController.create,
  );

  router.put(
    '/:id',
    authMiddleware.authenticate,
    authMiddleware.authorizeRoles('ADMIN'),
    validateRequest({ params: uuidParamSchema, body: updateEventBodySchema }),
    eventController.update,
  );

  router.delete(
    '/:id',
    authMiddleware.authenticate,
    authMiddleware.authorizeRoles('ADMIN'),
    validateRequest({ params: uuidParamSchema }),
    eventController.remove,
  );

  router.post(
    '/:id/add-seats',
    authMiddleware.authenticate,
    authMiddleware.authorizeRoles('ADMIN'),
    validateRequest({ params: uuidParamSchema, body: addSeatsBodySchema }),
    eventController.addSeats,
  );

  return router;
}
