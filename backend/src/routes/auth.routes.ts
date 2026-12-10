import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import { loginBodySchema, registerBodySchema } from '../validators/auth.validator';

export function createAuthRouter(
  authController: AuthController,
  authMiddleware: AuthMiddleware,
): Router {
  const router = Router();

  router.post('/register', validateRequest({ body: registerBodySchema }), authController.register);
  router.post('/login', validateRequest({ body: loginBodySchema }), authController.login);
  router.post('/logout', authController.logout);
  router.get('/me', authMiddleware.authenticate, authController.me);

  return router;
}
