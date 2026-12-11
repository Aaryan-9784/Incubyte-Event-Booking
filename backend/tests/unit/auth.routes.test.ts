import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { AuthController } from '../../src/controllers/auth.controller';
import { createAuthMiddleware } from '../../src/middleware/auth.middleware';
import { errorHandler } from '../../src/middleware/errorHandler';
import { AuthService } from '../../src/services/auth.service';
import { AuthResult, SafeUser } from '../../src/types/auth.types';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { ADMIN_USER_FIXTURE, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { asErrorBody, asSuccessBody } from '../helpers/httpTypes';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const TEST_JWT_SECRET = 'unit-test-jwt-secret-key-at-least-32-characters';

describe('Authentication & Authorization HTTP Endpoints', () => {
  let userRepository: InMemoryUserRepository;
  let passwordHasher: BcryptPasswordHasher;
  let tokenService: JwtTokenService;
  let app: express.Express;

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();
    passwordHasher = new BcryptPasswordHasher(4);
    tokenService = new JwtTokenService(TEST_JWT_SECRET, '1h');
    const authService = new AuthService(userRepository, passwordHasher, tokenService);
    const authController = new AuthController(authService);
    const authMiddleware = createAuthMiddleware({ tokenService, userRepository });

    const adminHash = await passwordHasher.hash(ADMIN_USER_FIXTURE.password);
    userRepository.seed({
      id: ADMIN_USER_FIXTURE.id,
      name: ADMIN_USER_FIXTURE.name,
      email: ADMIN_USER_FIXTURE.email,
      passwordHash: adminHash,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    app = createApp({
      authController,
      authMiddleware,
      configureExtraRoutes: (expressApp) => {
        // Test-only protected route verifying RBAC guard behavior for event creation
        expressApp.post(
          '/api/test-protected/events',
          authMiddleware.authenticate,
          authMiddleware.authorizeRoles('ADMIN'),
          (_req, res) => {
            res.status(201).json({ success: true, data: { created: true } });
          },
        );
      },
    });
  });

  describe('POST /api/auth/register', () => {
    it('succeeds with valid registration data and returns 201 without passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
      const body = asSuccessBody<AuthResult>(response);

      expect(response.status).toBe(201);
      expect(body.success).toBe(true);
      expect(body.data.user.email).toBe('aryan.patel@example.com');
      expect(body.data.user.role).toBe('USER');
      expect('passwordHash' in body.data.user).toBe(false);
      expect(body.data.accessToken).toEqual(expect.any(String));
    });

    it('rejects duplicate email with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
      const duplicateResponse = await request(app)
        .post('/api/auth/register')
        .send(VALID_USER_INPUT);
      const body = asErrorBody(duplicateResponse);

      expect(duplicateResponse.status).toBe(409);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid email with 400 Validation Error', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Aryan Patel',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      });
      const body = asErrorBody(response);

      expect(response.status).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects missing required fields with 400 Validation Error', async () => {
      const response = await request(app).post('/api/auth/register').send({
        email: 'onlyemail@example.com',
      });
      const body = asErrorBody(response);

      expect(response.status).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects public registration attempts to set ADMIN role', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...VALID_USER_INPUT,
          role: 'ADMIN',
        });
      const body = asErrorBody(response);

      expect(response.status).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    });

    it('returns 200 and access token for valid credentials', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: VALID_USER_INPUT.email,
        password: VALID_USER_INPUT.password,
      });
      const body = asSuccessBody<AuthResult>(response);

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.accessToken).toEqual(expect.any(String));
      expect('passwordHash' in body.data.user).toBe(false);
    });

    it('rejects invalid password with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: VALID_USER_INPUT.email,
        password: 'WrongPassword123!',
      });
      const body = asErrorBody(response);

      expect(response.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: VALID_USER_INPUT.password,
      });
      const body = asErrorBody(response);

      expect(response.status).toBe(401);
      expect(body.success).toBe(false);
    });

    it('rejects missing credentials with 400 Validation Error', async () => {
      const response = await request(app).post('/api/auth/login').send({});
      const body = asErrorBody(response);

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/auth/me (Authentication)', () => {
    it('rejects requests without an Authorization header with 401', async () => {
      const response = await request(app).get('/api/auth/me');
      const body = asErrorBody(response);

      expect(response.status).toBe(401);
      expect(body.success).toBe(false);
    });

    it('rejects requests with an invalid token with 401', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      const body = asErrorBody(response);

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('INVALID_TOKEN');
    });

    it('rejects requests with an expired token with 401', async () => {
      const expiredTokenService = new JwtTokenService(TEST_JWT_SECRET, '-5s');
      const expiredToken = expiredTokenService.signAccessToken({
        sub: ADMIN_USER_FIXTURE.id,
        email: ADMIN_USER_FIXTURE.email,
        role: 'ADMIN',
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      const body = asErrorBody(response);

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('TOKEN_EXPIRED');
    });

    it('identifies the authenticated user when given a valid token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
      const token = asSuccessBody<AuthResult>(registerRes).data.accessToken;

      const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      const meBody = asSuccessBody<{ user: SafeUser }>(meRes);

      expect(meRes.status).toBe(200);
      expect(meBody.success).toBe(true);
      expect(meBody.data.user.email).toBe('aryan.patel@example.com');
      expect(meBody.data.user.role).toBe('USER');
      expect('passwordHash' in meBody.data.user).toBe(false);
    });
  });

  describe('Role-Based Authorization (USER vs ADMIN)', () => {
    it('rejects unauthenticated requests to protected endpoints with 401', async () => {
      const response = await request(app).post('/api/test-protected/events').send({});
      expect(response.status).toBe(401);
    });

    it('rejects USER role from ADMIN-only endpoints with 403 Forbidden', async () => {
      const registerRes = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
      const userToken = asSuccessBody<AuthResult>(registerRes).data.accessToken;

      const response = await request(app)
        .post('/api/test-protected/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({});
      const body = asErrorBody(response);

      expect(response.status).toBe(403);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('FORBIDDEN');
    });

    it('allows ADMIN role to access ADMIN-only endpoints', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: ADMIN_USER_FIXTURE.email,
        password: ADMIN_USER_FIXTURE.password,
      });
      const adminToken = asSuccessBody<AuthResult>(loginRes).data.accessToken;

      const response = await request(app)
        .post('/api/test-protected/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});
      const body = asSuccessBody<{ created: boolean }>(response);

      expect(response.status).toBe(201);
      expect(body.success).toBe(true);
    });
  });

  describe('HttpOnly Cookie Authentication & CSRF Protection', () => {
    it('sets HttpOnly cookies on login, enforces CSRF on cookie mutations, and clears on logout', async () => {
      const agent = request.agent(app);
      const loginRes = await agent.post('/api/auth/login').send({
        email: ADMIN_USER_FIXTURE.email,
        password: ADMIN_USER_FIXTURE.password,
      });

      expect(loginRes.status).toBe(200);
      const setCookies = loginRes.headers['set-cookie'];
      expect(Array.isArray(setCookies)).toBe(true);
      const joined = (setCookies as unknown as string[]).join(';');
      expect(joined).toContain('access_token=');
      expect(joined).toContain('HttpOnly');
      expect(joined).toContain('csrf_token=');

      const loginBody = asSuccessBody<AuthResult & { csrfToken: string }>(loginRes);
      expect(loginBody.data.csrfToken).toEqual(expect.any(String));

      // Safe GET via HttpOnly cookie succeeds without X-CSRF-Token
      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);

      // Mutating POST via cookie WITHOUT X-CSRF-Token is blocked with 403
      const noCsrfRes = await agent.post('/api/test-protected/events').send({});
      expect(noCsrfRes.status).toBe(403);
      expect(asErrorBody(noCsrfRes).error.code).toBe('CSRF_TOKEN_INVALID');

      // Mutating POST via cookie WITH matching X-CSRF-Token succeeds
      const withCsrfRes = await agent
        .post('/api/test-protected/events')
        .set('X-CSRF-Token', loginBody.data.csrfToken)
        .send({});
      expect(withCsrfRes.status).toBe(201);

      // Logout clears cookies and subsequent /me fails with 401
      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(200);

      const afterLogoutMe = await agent.get('/api/auth/me');
      expect(afterLogoutMe.status).toBe(401);
    });
  });

  describe('Health & Error Handler Baseline', () => {
    it('returns 200 OK for GET /api/health', async () => {
      const response = await request(app).get('/api/health');
      const body = asSuccessBody<{ status: string }>(response);

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.status).toBe('ok');
    });

    it('returns 404 for unknown routes', async () => {
      const response = await request(app).get('/api/non-existent');
      const body = asErrorBody(response);

      expect(response.status).toBe(404);
      expect(body.error.code).toBe('ROUTE_NOT_FOUND');
    });

    it('handles errorHandler reference cleanly', () => {
      expect(typeof errorHandler).toBe('function');
    });

    it('allows configured CORS origin and omits CORS headers for unapproved origins', async () => {
      const allowedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:5173');
      expect(allowedRes.status).toBe(200);
      expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(allowedRes.headers['access-control-allow-credentials']).toBe('true');

      const blockedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://untrusted.example.com');
      expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('POST /api/auth/forgot-password and POST /api/auth/reset-password', () => {
    it('issues reset link on valid email, resets password, and rejects invalid/reused tokens', async () => {
      const { InMemoryPasswordResetRepository } =
        await import('../helpers/inMemoryPasswordResetRepository');
      const resetRepo = new InMemoryPasswordResetRepository(userRepository);
      let capturedUrl = '';
      const resetAuthService = new AuthService(userRepository, passwordHasher, tokenService, {
        passwordResetRepository: resetRepo,
        mailer: {
          sendPasswordResetEmail: ({ resetUrl }) => {
            capturedUrl = resetUrl;
            return Promise.resolve();
          },
        },
        resetBaseUrl: 'http://localhost:5173',
        resetTokenTtlMinutes: 15,
        includePreviewUrl: false,
      });
      const resetController = new AuthController(resetAuthService);
      const resetMiddleware = createAuthMiddleware({ tokenService, userRepository });
      const resetApp = createApp({
        authController: resetController,
        authMiddleware: resetMiddleware,
      });

      await request(resetApp).post('/api/auth/register').send(VALID_USER_INPUT);

      const invalidEmailRes = await request(resetApp)
        .post('/api/auth/forgot-password')
        .send({ email: 'not-an-email' });
      expect(invalidEmailRes.status).toBe(400);

      const forgotRes = await request(resetApp)
        .post('/api/auth/forgot-password')
        .send({ email: VALID_USER_INPUT.email });
      const forgotBody = asSuccessBody<{ requested: boolean; previewResetUrl?: string }>(forgotRes);
      expect(forgotRes.status).toBe(200);
      expect(forgotBody.data.requested).toBe(true);
      expect(forgotBody.data.previewResetUrl).toBeUndefined();
      expect(capturedUrl).toContain('/reset-password?token=');

      const token = new URL(capturedUrl).searchParams.get('token') ?? '';

      const weakRes = await request(resetApp)
        .post('/api/auth/reset-password')
        .send({ token, password: 'short' });
      expect(weakRes.status).toBe(400);

      const resetRes = await request(resetApp)
        .post('/api/auth/reset-password')
        .send({ token, password: 'BrandNewPassword!123' });
      expect(resetRes.status).toBe(200);

      const oldLogin = await request(resetApp)
        .post('/api/auth/login')
        .send({ email: VALID_USER_INPUT.email, password: VALID_USER_INPUT.password });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(resetApp)
        .post('/api/auth/login')
        .send({ email: VALID_USER_INPUT.email, password: 'BrandNewPassword!123' });
      expect(newLogin.status).toBe(200);

      const reuseRes = await request(resetApp)
        .post('/api/auth/reset-password')
        .send({ token, password: 'AnotherPassword!456' });
      expect(reuseRes.status).toBe(400);
      expect(asErrorBody(reuseRes).error.code).toBe('INVALID_OR_EXPIRED_RESET_TOKEN');
    });
  });
});
