import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository } from '../repositories/user.repository';
import { UserRole } from '../types/auth.types';
import { asyncHandler } from '../utils/asyncHandler';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_TOKEN_COOKIE,
  parseCookies,
  verifyCsrfTokens,
} from '../utils/cookies';
import { ITokenService } from '../utils/jwt';

export interface AuthMiddlewareDeps {
  tokenService: ITokenService;
  userRepository: IUserRepository;
}

export interface AuthMiddleware {
  authenticate: RequestHandler;
  authorizeRoles: (...allowedRoles: UserRole[]) => RequestHandler;
}

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

interface ExtractedAuth {
  token: string;
  viaCookie: boolean;
  cookieCsrfToken?: string;
}

function extractAuthToken(req: Request): ExtractedAuth {
  const authorizationHeader = req.headers.authorization;
  if (authorizationHeader) {
    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Invalid Authorization header format', 'INVALID_TOKEN');
    }
    return { token, viaCookie: false };
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[ACCESS_TOKEN_COOKIE];
  if (cookieToken) {
    return {
      token: cookieToken,
      viaCookie: true,
      cookieCsrfToken: cookies[CSRF_TOKEN_COOKIE],
    };
  }

  throw new UnauthorizedError('Missing authentication credentials', 'MISSING_TOKEN');
}

export function createAuthMiddleware(deps: AuthMiddlewareDeps): AuthMiddleware {
  const authenticate = asyncHandler(
    async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
      const extracted = extractAuthToken(req);
      const payload = deps.tokenService.verifyAccessToken(extracted.token);

      if (extracted.viaCookie && !SAFE_HTTP_METHODS.has(req.method.toUpperCase())) {
        const headerCsrf = req.headers['x-csrf-token'];
        const headerToken = Array.isArray(headerCsrf) ? headerCsrf[0] : headerCsrf;
        if (!verifyCsrfTokens(headerToken, extracted.cookieCsrfToken)) {
          throw new ForbiddenError('Invalid or missing CSRF token', 'CSRF_TOKEN_INVALID');
        }
      }

      const user = await deps.userRepository.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('Authenticated user no longer exists', 'INVALID_TOKEN');
      }

      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
      };
      next();
    },
  );

  const authorizeRoles = (...allowedRoles: UserRole[]): RequestHandler => {
    return (req: Request, _res: Response, next: NextFunction): void => {
      if (!req.user) {
        next(new UnauthorizedError('Authentication required', 'UNAUTHORIZED'));
        return;
      }

      if (!allowedRoles.includes(req.user.role)) {
        next(new ForbiddenError('Insufficient permissions to perform this action', 'FORBIDDEN'));
        return;
      }

      next();
    };
  };

  return {
    authenticate,
    authorizeRoles,
  };
}
