import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { AuthResult, SafeUser } from '../../src/types/auth.types';
import { ADMIN_USER_FIXTURE, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { buildCreateEventInput } from '../fixtures/event.fixtures';
import { asSuccessBody } from '../helpers/httpTypes';
import { assertSafeTestDatabase } from '../helpers/testDbGuard';

jest.setTimeout(60000);

describe('Authentication Integration Tests (PostgreSQL)', () => {
  beforeAll(async () => {
    assertSafeTestDatabase();
    await prisma.$connect();
  });

  beforeEach(async () => {
    assertSafeTestDatabase();
    await prisma.passwordResetToken.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('persists registered user, verifies login, /api/auth/me, and rejects duplicate email', async () => {
    const app = createApp();

    const first = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    const firstBody = asSuccessBody<AuthResult>(first);

    expect(first.status).toBe(201);
    expect(firstBody.data.user.role).toBe('USER');

    const stored = await prisma.user.findUnique({
      where: { email: 'aryan.patel@example.com' },
    });
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toBe(VALID_USER_INPUT.password);

    const duplicate = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    expect(duplicate.status).toBe(409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: VALID_USER_INPUT.email,
      password: VALID_USER_INPUT.password,
    });
    expect(loginRes.status).toBe(200);
    const token = asSuccessBody<AuthResult>(loginRes).data.accessToken;

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(asSuccessBody<{ user: SafeUser }>(meRes).data.user.email).toBe(
      'aryan.patel@example.com',
    );
  });

  it('enforces authentication and ADMIN role authorization against PostgreSQL', async () => {
    const app = createApp();
    const adminHash = await bcrypt.hash(ADMIN_USER_FIXTURE.password, 4);

    await prisma.user.create({
      data: {
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });

    // Unauthenticated request rejected
    const unauthRes = await request(app).post('/api/events').send(buildCreateEventInput());
    expect(unauthRes.status).toBe(401);

    // Regular USER rejected from ADMIN endpoint
    const regUser = await request(app).post('/api/auth/register').send(VALID_USER_INPUT);
    const userToken = asSuccessBody<AuthResult>(regUser).data.accessToken;
    const forbiddenRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(buildCreateEventInput());
    expect(forbiddenRes.status).toBe(403);

    // ADMIN allowed to create event
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: ADMIN_USER_FIXTURE.email,
      password: ADMIN_USER_FIXTURE.password,
    });
    const adminToken = asSuccessBody<AuthResult>(adminLogin).data.accessToken;
    const createdRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildCreateEventInput());
    expect(createdRes.status).toBe(201);
  });

  it('persists hashed password reset token, resets password in PostgreSQL, and blocks token reuse', async () => {
    const app = createApp();
    await request(app).post('/api/auth/register').send(VALID_USER_INPUT);

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: VALID_USER_INPUT.email });
    expect(forgotRes.status).toBe(200);
    const body = asSuccessBody<{ requested: boolean; previewResetUrl?: string }>(forgotRes);
    expect(body.data.requested).toBe(true);
    expect(body.data.previewResetUrl).toContain('/reset-password?token=');

    const token = new URL(body.data.previewResetUrl ?? '').searchParams.get('token') ?? '';
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'PostgreSQLNewPassword!99' });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: VALID_USER_INPUT.email, password: VALID_USER_INPUT.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: VALID_USER_INPUT.email, password: 'PostgreSQLNewPassword!99' });
    expect(newLogin.status).toBe(200);

    const replayRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'AnotherPassword!99' });
    expect(replayRes.status).toBe(400);
  });
});
