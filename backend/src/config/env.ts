import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.test') });
} else {
  dotenv.config();
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().min(1, 'DIRECT_URL is required'),
  TEST_DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(14).optional(),
});

export type EnvConfig = z.infer<typeof envSchema> & {
  BCRYPT_SALT_ROUNDS: number;
};

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const defaultSaltRounds = parsed.data.NODE_ENV === 'test' ? 4 : 12;

  return {
    ...parsed.data,
    BCRYPT_SALT_ROUNDS: parsed.data.BCRYPT_SALT_ROUNDS ?? defaultSaltRounds,
  };
}

export const env = parseEnv();
