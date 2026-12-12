import cors from 'cors';
import express, { Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { checkDatabaseReadiness, prisma } from './config/database';
import { env, getEffectiveAllowedOrigins } from './config/env';
import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { AuthMiddleware, createAuthMiddleware } from './middleware/auth.middleware';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { PrismaBookingRepository } from './repositories/booking.repository';
import { PrismaEventRepository } from './repositories/event.repository';
import { PrismaPasswordResetRepository } from './repositories/passwordReset.repository';
import { PrismaUserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { createHealthRouter, DatabaseHealthCheck } from './routes/health.routes';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';
import { JwtTokenService } from './utils/jwt';
import { AppsScriptMailer, BrevoMailer, LoggingMailer, NodemailerMailer } from './utils/mailer';
import { BcryptPasswordHasher } from './utils/password';
import { RazorpayGateway } from './utils/razorpay';

export interface AppDependencies {
  authController?: AuthController;
  authMiddleware?: AuthMiddleware;
  eventController?: EventController;
  bookingController?: BookingController;
  checkDatabaseHealth?: DatabaseHealthCheck;
  allowedOrigins?: string[];
  configureExtraRoutes?: (app: Express) => void;
}

function buildDefaultDependencies(): Required<
  Pick<
    AppDependencies,
    'authController' | 'authMiddleware' | 'eventController' | 'bookingController'
  >
> {
  const userRepository = new PrismaUserRepository(prisma);
  const passwordResetRepository = new PrismaPasswordResetRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(env.BCRYPT_SALT_ROUNDS);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
  const mailer = env.EMAIL_WEBHOOK_URL
    ? new AppsScriptMailer({
        webhookUrl: env.EMAIL_WEBHOOK_URL,
        secret: env.EMAIL_WEBHOOK_SECRET,
      })
    : env.BREVO_API_KEY
      ? new BrevoMailer({
          apiKey: env.BREVO_API_KEY,
          fromAddress:
            env.EMAIL_FROM ??
            (env.SMTP_USER
              ? `Incubyte Event Booking <${env.SMTP_USER}>`
              : 'Incubyte Event Booking <noreply@incubyte.example.com>'),
        })
      : env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
        ? new NodemailerMailer({
            host: env.SMTP_HOST,
            port: env.SMTP_PORT,
            secure:
              env.SMTP_SECURE !== undefined ? env.SMTP_SECURE === 'true' : env.SMTP_PORT === 465,
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
            fromAddress: env.EMAIL_FROM ?? `Incubyte Event Booking <${env.SMTP_USER}>`,
          })
        : new LoggingMailer(env.NODE_ENV !== 'production');
  const resetBaseUrl = env.ALLOWED_ORIGINS[0] ?? 'http://localhost:5173';

  const authService = new AuthService(userRepository, passwordHasher, tokenService, {
    passwordResetRepository,
    mailer,
    resetBaseUrl,
    resetTokenTtlMinutes: env.RESET_TOKEN_TTL_MINUTES,
    includePreviewUrl: env.NODE_ENV !== 'production',
  });
  const eventService = new EventService(eventRepository);
  const paymentGateway = new RazorpayGateway({
    keyId: env.RAZORPAY_KEY_ID,
    keySecret: env.RAZORPAY_KEY_SECRET,
  });
  const bookingService = new BookingService(bookingRepository, paymentGateway, {
    mailer,
    userRepository,
  });

  return {
    authController: new AuthController(authService),
    authMiddleware: createAuthMiddleware({ tokenService, userRepository }),
    eventController: new EventController(eventService),
    bookingController: new BookingController(bookingService),
  };
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();
  const needsDefaults =
    !deps.authController ||
    !deps.authMiddleware ||
    !deps.eventController ||
    !deps.bookingController;
  const defaults = needsDefaults ? buildDefaultDependencies() : undefined;

  const authController = deps.authController ?? defaults?.authController;
  const authMiddleware = deps.authMiddleware ?? defaults?.authMiddleware;
  const eventController = deps.eventController ?? defaults?.eventController;
  const bookingController = deps.bookingController ?? defaults?.bookingController;

  if (!authController || !authMiddleware || !eventController || !bookingController) {
    throw new Error('Failed to initialize application dependencies');
  }

  const allowedOriginSet = new Set(
    (deps.allowedOrigins ?? getEffectiveAllowedOrigins(env))
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter((origin) => origin.length > 0 && origin !== '*')
      .map((origin) => {
        try {
          return new URL(origin).origin;
        } catch {
          return origin;
        }
      }),
  );

  const corsMiddleware = cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }
      try {
        const normalizedOrigin = new URL(requestOrigin).origin;
        callback(null, allowedOriginSet.has(normalizedOrigin));
      } catch {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    optionsSuccessStatus: 204,
  });

  app.set('trust proxy', 1);
  // Ensure CORS runs before Helmet, rate limiters, routes, auth middleware, and error handlers
  app.use((_req, res, next) => {
    res.vary('Origin');
    next();
  });
  app.use(corsMiddleware);
  app.options('*', corsMiddleware, (_req, res) => {
    res.status(204).end();
  });
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(requestLogger);

  const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 5000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again later',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later',
      },
    },
  });

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 1000 : 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication requests, please try again later',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication requests, please try again later',
      },
    },
  });

  const hasInjectedDeps = Boolean(
    deps.authController || deps.authMiddleware || deps.eventController || deps.bookingController,
  );
  const healthCheck =
    deps.checkDatabaseHealth ??
    (hasInjectedDeps ? () => Promise.resolve(true) : checkDatabaseReadiness);

  app.use('/api', apiRateLimiter);
  app.use('/api/health', createHealthRouter(healthCheck));
  app.use('/api/auth', authRateLimiter, createAuthRouter(authController, authMiddleware));
  app.use('/api/events', createEventRouter(eventController, authMiddleware));
  app.use('/api', createBookingRouter(bookingController, authMiddleware));

  if (deps.configureExtraRoutes) {
    deps.configureExtraRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
