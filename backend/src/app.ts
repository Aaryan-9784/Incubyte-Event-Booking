import cors from 'cors';
import express, { Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { prisma } from './config/database';
import { env } from './config/env';
import { AuthController } from './controllers/auth.controller';
import { AuthMiddleware, createAuthMiddleware } from './middleware/auth.middleware';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { PrismaUserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createHealthRouter } from './routes/health.routes';
import { AuthService } from './services/auth.service';
import { JwtTokenService } from './utils/jwt';
import { BcryptPasswordHasher } from './utils/password';

export interface AppDependencies {
  authController?: AuthController;
  authMiddleware?: AuthMiddleware;
  configureExtraRoutes?: (app: Express) => void;
}

function buildDefaultDependencies(): Required<
  Pick<AppDependencies, 'authController' | 'authMiddleware'>
> {
  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(env.BCRYPT_SALT_ROUNDS);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const authService = new AuthService(userRepository, passwordHasher, tokenService);

  return {
    authController: new AuthController(authService),
    authMiddleware: createAuthMiddleware({ tokenService, userRepository }),
  };
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();
  const resolved =
    deps.authController && deps.authMiddleware
      ? { authController: deps.authController, authMiddleware: deps.authMiddleware }
      : buildDefaultDependencies();

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(requestLogger);

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 1000 : 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication requests, please try again later',
      },
    },
  });

  app.use('/api/health', createHealthRouter());
  app.use(
    '/api/auth',
    authRateLimiter,
    createAuthRouter(resolved.authController, resolved.authMiddleware),
  );

  if (deps.configureExtraRoutes) {
    deps.configureExtraRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
