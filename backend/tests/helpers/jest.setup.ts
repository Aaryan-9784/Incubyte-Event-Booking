import dotenv from 'dotenv';
import path from 'node:path';

// Load isolated test configuration (.env.test) with override: true before PrismaClient initializes
dotenv.config({ path: path.resolve(process.cwd(), '.env.test'), override: true });

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/event_booking_test';
process.env.DIRECT_URL =
  process.env.DIRECT_URL || 'postgresql://test:test@localhost:5432/event_booking_test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'unit-test-jwt-secret-key-at-least-32-characters';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
process.env.BCRYPT_SALT_ROUNDS = process.env.BCRYPT_SALT_ROUNDS || '4';
