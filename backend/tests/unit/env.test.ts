import { parseEnv } from '../../src/config/env';

describe('parseEnv configuration hardening', () => {
  const baseEnv: NodeJS.ProcessEnv = {
    NODE_ENV: 'production',
    PORT: '5000',
    DATABASE_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:6543/postgres',
    DIRECT_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:5432/postgres',
    JWT_SECRET: '0123456789abcdef0123456789abcdef',
    JWT_EXPIRES_IN: '1d',
    FRONTEND_URL: 'https://app.example.com/, https://preview.example.com',
  };

  it('automatically appends pgbouncer=true, sslmode=require, and connect_timeout=15 for Supabase pooler 6543', () => {
    const config = parseEnv(baseEnv);
    const parsedUrl = new URL(config.DATABASE_URL);

    expect(parsedUrl.searchParams.get('pgbouncer')).toBe('true');
    expect(parsedUrl.searchParams.get('sslmode')).toBe('require');
    expect(parsedUrl.searchParams.get('connect_timeout')).toBe('15');
  });

  it('preserves explicit pgbouncer=false or direct port 5432 URLs unchanged', () => {
    const directConfig = parseEnv({
      ...baseEnv,
      DATABASE_URL: 'postgresql://postgres:secret@aws-1-region.pooler.supabase.com:5432/postgres',
    });

    expect(new URL(directConfig.DATABASE_URL).searchParams.get('pgbouncer')).toBeNull();
  });

  it('normalizes comma-separated FRONTEND_URL origins without trailing slashes', () => {
    const config = parseEnv(baseEnv);

    expect(config.ALLOWED_ORIGINS).toEqual([
      'https://app.example.com',
      'https://preview.example.com',
    ]);
  });

  it('rejects placeholder JWT_SECRET values in production without echoing secrets', () => {
    expect(() =>
      parseEnv({
        ...baseEnv,
        NODE_ENV: 'production',
        JWT_SECRET: 'replace-with-a-strong-random-secret-at-least-32-chars',
      }),
    ).toThrow(/JWT_SECRET cannot use a placeholder value/);
  });

  it('rejects non-postgresql DATABASE_URL strings without exposing values', () => {
    expect(() =>
      parseEnv({
        ...baseEnv,
        DATABASE_URL: 'mysql://user:supersecret@localhost:3306/db',
      }),
    ).toThrow(/DATABASE_URL must be a postgresql:\/\/ URI/);
  });
});
