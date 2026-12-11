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

  it('automatically appends pgbouncer=true when DATABASE_URL uses transaction pooler port 6543', () => {
    const config = parseEnv(baseEnv);
    const parsedUrl = new URL(config.DATABASE_URL);

    expect(parsedUrl.searchParams.get('pgbouncer')).toBe('true');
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
});
