import { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { getEffectiveAllowedOrigins, parseEnv } from '../../src/config/env';
import { AuthController } from '../../src/controllers/auth.controller';
import { BookingController } from '../../src/controllers/booking.controller';
import { EventController } from '../../src/controllers/event.controller';
import { ForbiddenError } from '../../src/errors/AppError';
import { createAuthMiddleware } from '../../src/middleware/auth.middleware';
import { AuthService } from '../../src/services/auth.service';
import { BookingService } from '../../src/services/booking.service';
import { EventService } from '../../src/services/event.service';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { ADMIN_USER_FIXTURE } from '../fixtures/auth.fixtures';
import { InMemoryBookingRepository } from '../helpers/inMemoryBookingRepository';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const VERCEL_ORIGIN = 'https://incubyte-event-booking.vercel.app';
const LOCALHOST_ORIGIN = 'http://localhost:5173';
const UNTRUSTED_ORIGIN = 'https://untrusted.example.com';

function createTestCorsApp(): Express {
  const userRepo = new InMemoryUserRepository();
  const eventRepo = new InMemoryEventRepository();
  const bookingRepo = new InMemoryBookingRepository(eventRepo);
  const passwordHasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService('unit-test-jwt-secret-key-at-least-32-characters', '1h');

  void passwordHasher.hash(ADMIN_USER_FIXTURE.password).then((hash) => {
    userRepo.seed({
      id: ADMIN_USER_FIXTURE.id,
      name: ADMIN_USER_FIXTURE.name,
      email: ADMIN_USER_FIXTURE.email,
      passwordHash: hash,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(bookingRepo);

  return createApp({
    authController: new AuthController(authService),
    authMiddleware: createAuthMiddleware({ tokenService, userRepository: userRepo }),
    eventController: new EventController(eventService),
    bookingController: new BookingController(bookingService),
    configureExtraRoutes: (appInstance) => {
      appInstance.get('/api/test-cors-forbidden', () => {
        throw new ForbiddenError('Forbidden test endpoint', 'FORBIDDEN');
      });
      appInstance.get('/api/test-cors-error', () => {
        throw new Error('Simulated unexpected 500 error');
      });
    },
  });
}

describe('CORS & Origin Hardening', () => {
  const app = createTestCorsApp();

  it('allows the exact production Vercel origin with credentials on 200 GET /api/events', async () => {
    const res = await request(app).get('/api/events').set('Origin', VERCEL_ORIGIN);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(VERCEL_ORIGIN);
    expect(res.headers['access-control-allow-origin']).not.toBe('*');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers['vary']).toContain('Origin');
  });

  it('includes CORS headers on 401 unauthorized /api/auth/me responses for Vercel origin', async () => {
    const res = await request(app).get('/api/auth/me').set('Origin', VERCEL_ORIGIN);

    expect(res.status).toBe(401);
    expect(res.headers['access-control-allow-origin']).toBe(VERCEL_ORIGIN);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('includes CORS headers on 403 and 500 error responses for allowed origins', async () => {
    const forbiddenRes = await request(app)
      .get('/api/test-cors-forbidden')
      .set('Origin', VERCEL_ORIGIN);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.headers['access-control-allow-origin']).toBe(VERCEL_ORIGIN);
    expect(forbiddenRes.headers['access-control-allow-credentials']).toBe('true');

    const serverErrorRes = await request(app)
      .get('/api/test-cors-error')
      .set('Origin', VERCEL_ORIGIN);
    expect(serverErrorRes.status).toBe(500);
    expect(serverErrorRes.headers['access-control-allow-origin']).toBe(VERCEL_ORIGIN);
    expect(serverErrorRes.headers['access-control-allow-credentials']).toBe('true');
  });

  it('handles OPTIONS preflight requests for Vercel and localhost origins with credentials', async () => {
    for (const origin of [VERCEL_ORIGIN, LOCALHOST_ORIGIN]) {
      const preflight = await request(app)
        .options('/api/events')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type,Authorization,X-CSRF-Token');

      expect(preflight.status).toBe(204);
      expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      expect(preflight.headers['access-control-allow-credentials']).toBe('true');
      expect(preflight.headers['access-control-allow-methods']).toContain('POST');
      expect(preflight.headers['access-control-allow-headers']).toContain('X-CSRF-Token');
    }
  });

  it('rejects unapproved origins without Access-Control-Allow-Origin or wildcard', async () => {
    const getRes = await request(app).get('/api/events').set('Origin', UNTRUSTED_ORIGIN);
    expect(getRes.headers['access-control-allow-origin']).toBeUndefined();
    expect(getRes.headers['access-control-allow-credentials']).toBeUndefined();

    const preflightRes = await request(app)
      .options('/api/events')
      .set('Origin', UNTRUSTED_ORIGIN)
      .set('Access-Control-Request-Method', 'GET');
    expect(preflightRes.headers['access-control-allow-origin']).toBeUndefined();
    expect(preflightRes.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('normalizes FRONTEND_URL quotes/paths and guarantees production Vercel + dev localhost origins', () => {
    const parsedProd = parseEnv({
      NODE_ENV: 'production',
      PORT: '10000',
      DATABASE_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:6543/postgres',
      DIRECT_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:5432/postgres',
      JWT_SECRET: '0123456789abcdef0123456789abcdef',
      JWT_EXPIRES_IN: '1d',
      FRONTEND_URL: '"https://incubyte-event-booking.vercel.app/events/"',
    });

    expect(parsedProd.ALLOWED_ORIGINS).toEqual([VERCEL_ORIGIN]);
    expect(getEffectiveAllowedOrigins(parsedProd)).toContain(VERCEL_ORIGIN);
    expect(getEffectiveAllowedOrigins(parsedProd)).not.toContain('*');

    const prodWithWrongEnv = parseEnv({
      NODE_ENV: 'production',
      PORT: '10000',
      DATABASE_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:6543/postgres',
      DIRECT_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:5432/postgres',
      JWT_SECRET: '0123456789abcdef0123456789abcdef',
      JWT_EXPIRES_IN: '1d',
      FRONTEND_URL: 'https://preview.example.com',
    });
    expect(getEffectiveAllowedOrigins(prodWithWrongEnv)).toEqual([
      'https://preview.example.com',
      VERCEL_ORIGIN,
    ]);

    const devConfig = parseEnv({
      NODE_ENV: 'development',
      PORT: '5000',
      DATABASE_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:6543/postgres',
      DIRECT_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:5432/postgres',
      JWT_SECRET: '0123456789abcdef0123456789abcdef',
      JWT_EXPIRES_IN: '1d',
      FRONTEND_URL: 'http://localhost:5173',
    });
    expect(getEffectiveAllowedOrigins(devConfig)).toEqual([LOCALHOST_ORIGIN, VERCEL_ORIGIN]);
  });
});
