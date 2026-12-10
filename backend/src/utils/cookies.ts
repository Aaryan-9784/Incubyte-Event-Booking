import { randomBytes, timingSafeEqual } from 'node:crypto';
import { CookieOptions, Response } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const CSRF_TOKEN_COOKIE = 'csrf_token';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  const parsed: Record<string, string> = {};
  const pairs = cookieHeader.split(';');

  for (const pair of pairs) {
    const separatorIndex = pair.indexOf('=');
    if (separatorIndex === -1) continue;
    const key = pair.slice(0, separatorIndex).trim();
    const rawValue = pair.slice(separatorIndex + 1).trim();
    if (!key) continue;
    try {
      parsed[key] = decodeURIComponent(rawValue);
    } catch {
      parsed[key] = rawValue;
    }
  }

  return parsed;
}

export function generateCsrfToken(): string {
  return randomBytes(24).toString('hex');
}

export function verifyCsrfTokens(
  headerToken: string | undefined,
  cookieToken: string | undefined,
): boolean {
  if (!headerToken || !cookieToken) {
    return false;
  }
  const a = Buffer.from(headerToken, 'utf8');
  const b = Buffer.from(cookieToken, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

function buildCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  csrfToken: string,
  isProduction: boolean,
): void {
  const options = buildCookieOptions(isProduction);
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, options);
  res.cookie(CSRF_TOKEN_COOKIE, csrfToken, options);
}

export function setCsrfCookie(res: Response, csrfToken: string, isProduction: boolean): void {
  res.cookie(CSRF_TOKEN_COOKIE, csrfToken, buildCookieOptions(isProduction));
}

export function clearAuthCookies(res: Response, isProduction: boolean): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(ACCESS_TOKEN_COOKIE, options);
  res.clearCookie(CSRF_TOKEN_COOKIE, options);
}
