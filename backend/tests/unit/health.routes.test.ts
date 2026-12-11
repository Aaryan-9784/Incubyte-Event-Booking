import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthController } from '../../src/controllers/auth.controller';
import { BookingController } from '../../src/controllers/booking.controller';
import { EventController } from '../../src/controllers/event.controller';
import { createAuthMiddleware } from '../../src/middleware/auth.middleware';
import { AuthService } from '../../src/services/auth.service';
import { BookingService } from '../../src/services/booking.service';
import { EventService } from '../../src/services/event.service';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { asSuccessBody } from '../helpers/httpTypes';
import { InMemoryBookingRepository } from '../helpers/inMemoryBookingRepository';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

interface HealthPayload {
  status: string;
  liveness: string;
  database?: string;
  timestamp: string;
}

interface DegradedHealthBody {
  success: boolean;
  message: string;
  error: {
    code: string;
    message: string;
  };
  data: HealthPayload;
}

function createHealthTestApp(checkDatabaseHealth: () => Promise<boolean>) {
  const userRepo = new InMemoryUserRepository();
  const eventRepo = new InMemoryEventRepository();
  const bookingRepo = new InMemoryBookingRepository(eventRepo);
  const passwordHasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService('unit-test-jwt-secret-key-at-least-32-characters', '1h');

  return createApp({
    authController: new AuthController(new AuthService(userRepo, passwordHasher, tokenService)),
    authMiddleware: createAuthMiddleware({ tokenService, userRepository: userRepo }),
    eventController: new EventController(new EventService(eventRepo)),
    bookingController: new BookingController(new BookingService(bookingRepo)),
    checkDatabaseHealth,
  });
}

describe('Health & Database Readiness Endpoints', () => {
  it('returns 200 with liveness up and database connected when readiness check passes', async () => {
    const app = createHealthTestApp(() => Promise.resolve(true));

    const res = await request(app).get('/api/health');
    const body = asSuccessBody<HealthPayload>(res);

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.liveness).toBe('up');
    expect(body.data.database).toBe('connected');
  });

  it('returns 503 with database disconnected when database readiness check fails', async () => {
    const app = createHealthTestApp(() => Promise.resolve(false));

    const res = await request(app).get('/api/health');
    const body = res.body as DegradedHealthBody;

    expect(res.status).toBe(503);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('DATABASE_UNAVAILABLE');
    expect(body.data.status).toBe('degraded');
    expect(body.data.liveness).toBe('up');
    expect(body.data.database).toBe('disconnected');
  });

  it('returns 200 on /api/health/live even when database is disconnected', async () => {
    const app = createHealthTestApp(() => Promise.resolve(false));

    const res = await request(app).get('/api/health/live');
    const body = asSuccessBody<HealthPayload>(res);

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.liveness).toBe('up');
  });
});
