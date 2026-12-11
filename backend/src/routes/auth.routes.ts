import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { AuthMiddleware } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validateRequest';
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
} from '../validators/auth.validator';

export function createAuthRouter(
  authController: AuthController,
  authMiddleware: AuthMiddleware,
): Router {
  const router = Router();

  router.post('/register', validateRequest({ body: registerBodySchema }), authController.register);
  router.post('/login', validateRequest({ body: loginBodySchema }), authController.login);
  router.post(
    '/forgot-password',
    validateRequest({ body: forgotPasswordBodySchema }),
    authController.forgotPassword,
  );
  router.post(
    '/reset-password',
    validateRequest({ body: resetPasswordBodySchema }),
    authController.resetPassword,
  );
  router.post('/logout', authController.logout);
  router.get('/me', authMiddleware.authenticate, authController.me);

  return router;
}
