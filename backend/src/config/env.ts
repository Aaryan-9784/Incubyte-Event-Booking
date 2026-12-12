import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.test') });
} else {
  dotenv.config();
}

const PLACEHOLDER_JWT_PATTERNS = [
  /replace-with/i,
  /changeme/i,
  /your-secret/i,
  /^unit-test/i,
  /^test-only/i,
  /^ci-test/i,
  /^example/i,
];

function isPostgresConnectionString(value: string): boolean {
  return value.startsWith('postgresql://') || value.startsWith('postgres://');
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine(isPostgresConnectionString, 'DATABASE_URL must be a postgresql:// URI'),
  DIRECT_URL: z
    .string()
    .min(1, 'DIRECT_URL is required')
    .refine(isPostgresConnectionString, 'DIRECT_URL must be a postgresql:// URI'),
  TEST_DATABASE_URL: z
    .string()
    .refine(isPostgresConnectionString, 'TEST_DATABASE_URL must be a postgresql:// URI')
    .optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  FRONTEND_URL: z.string().min(1).default('http://localhost:5173'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(14).optional(),
  SMTP_HOST: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  SMTP_PORT: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.coerce.number().int().min(1).max(65535).default(587),
  ),
  SMTP_SECURE: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.enum(['true', 'false']).optional(),
  ),
  SMTP_USER: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  SMTP_PASS: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().min(1).optional(),
  ),
  EMAIL_FROM: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  BREVO_API_KEY: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  EMAIL_WEBHOOK_URL: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().url().optional(),
  ),
  EMAIL_WEBHOOK_SECRET: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(120).default(15),
  RAZORPAY_KEY_ID: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  RAZORPAY_KEY_SECRET: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
});

export const PRODUCTION_FRONTEND_ORIGIN = 'https://incubyte-event-booking.vercel.app';
export const LOCAL_DEV_FRONTEND_ORIGIN = 'http://localhost:5173';

function normalizeOrigin(rawOrigin: string): string {
  const unquoted = rawOrigin
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
  const parsedUrl = new URL(unquoted);
  return parsedUrl.origin;
}

function parseAllowedOrigins(rawFrontendUrl: string): string[] {
  const candidates = rawFrontendUrl
    .split(',')
    .map((item) =>
      item
        .trim()
        .replace(/^['"]+|['"]+$/g, '')
        .trim(),
    )
    .filter((item) => item.length > 0);

  const origins: string[] = [];
  for (const candidate of candidates) {
    if (candidate === '*') {
      throw new Error('Wildcard "*" is not permitted in FRONTEND_URL when credentials are enabled');
    }
    const check = z.string().url().safeParse(candidate);
    if (!check.success) {
      throw new Error(`Invalid origin in FRONTEND_URL: "${candidate}"`);
    }
    const canonicalOrigin = normalizeOrigin(candidate);
    if (!origins.includes(canonicalOrigin)) {
      origins.push(canonicalOrigin);
    }
  }

  return origins;
}

export function getEffectiveAllowedOrigins(
  config: Pick<EnvConfig, 'NODE_ENV' | 'ALLOWED_ORIGINS'>,
): string[] {
  const origins = [...config.ALLOWED_ORIGINS];

  if (config.NODE_ENV !== 'production' && !origins.includes(LOCAL_DEV_FRONTEND_ORIGIN)) {
    origins.push(LOCAL_DEV_FRONTEND_ORIGIN);
  }

  if (!origins.includes(PRODUCTION_FRONTEND_ORIGIN)) {
    origins.push(PRODUCTION_FRONTEND_ORIGIN);
  }

  return origins;
}

export type EnvConfig = z.infer<typeof envSchema> & {
  BCRYPT_SALT_ROUNDS: number;
  ALLOWED_ORIGINS: string[];
};

function normalizeDatabaseUrl(rawDatabaseUrl: string): string {
  try {
    const parsedUrl = new URL(rawDatabaseUrl);
    const isSupabaseHost =
      parsedUrl.hostname.endsWith('.pooler.supabase.com') ||
      parsedUrl.hostname.endsWith('.supabase.co');

    if (parsedUrl.port === '6543' && !parsedUrl.searchParams.has('pgbouncer')) {
      parsedUrl.searchParams.set('pgbouncer', 'true');
    }
    if (isSupabaseHost && !parsedUrl.searchParams.has('sslmode')) {
      parsedUrl.searchParams.set('sslmode', 'require');
    }
    if (
      parsedUrl.hostname.endsWith('.pooler.supabase.com') &&
      !parsedUrl.searchParams.has('connect_timeout')
    ) {
      parsedUrl.searchParams.set('connect_timeout', '15');
    }
    return parsedUrl.toString();
  } catch {
    return rawDatabaseUrl;
  }
}

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  if (
    parsed.data.NODE_ENV === 'production' &&
    PLACEHOLDER_JWT_PATTERNS.some((pattern) => pattern.test(parsed.data.JWT_SECRET))
  ) {
    throw new Error(
      'Invalid environment configuration: JWT_SECRET cannot use a placeholder value in production',
    );
  }

  const defaultSaltRounds = parsed.data.NODE_ENV === 'test' ? 4 : 12;

  return {
    ...parsed.data,
    DATABASE_URL: normalizeDatabaseUrl(parsed.data.DATABASE_URL),
    BCRYPT_SALT_ROUNDS: parsed.data.BCRYPT_SALT_ROUNDS ?? defaultSaltRounds,
    ALLOWED_ORIGINS: parseAllowedOrigins(parsed.data.FRONTEND_URL),
  };
}

export const env = parseEnv();
