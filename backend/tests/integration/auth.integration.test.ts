import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { AuthResult } from '../../src/types/auth.types';
import { VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { asSuccessBody } from '../helpers/httpTypes';

const testDbUrl = process.env.TEST_DATABASE_URL;

jest.setTimeout(30000);

describe('Authentication Integration Tests (PostgreSQL)', () => {
  beforeAll(async () => {
    if (!testDbUrl) {
      throw new Error(
        'TEST_DATABASE_URL is not configured. Refusing to run integration tests without an isolated test database.',
      );
    }
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('persists registered user to PostgreSQL and rejects duplicate email', async () => {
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
  });
});
