import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository } from '../repositories/user.repository';
import { UserRole } from '../types/auth.types';
import { asyncHandler } from '../utils/asyncHandler';
import { ITokenService } from '../utils/jwt';

export interface AuthMiddlewareDeps {
  tokenService: ITokenService;
  userRepository: IUserRepository;
}

export interface AuthMiddleware {
  authenticate: RequestHandler;
  authorizeRoles: (...allowedRoles: UserRole[]) => RequestHandler;
}

function extractBearerToken(authorizationHeader: string | undefined): string {
  if (!authorizationHeader) {
    throw new UnauthorizedError('Missing Authorization header', 'MISSING_TOKEN');
  }

  const [scheme, token] = authorizationHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new UnauthorizedError('Invalid Authorization header format', 'INVALID_TOKEN');
  }

  return token;
}

export function createAuthMiddleware(deps: AuthMiddlewareDeps): AuthMiddleware {
  const authenticate = asyncHandler(
    async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
      const token = extractBearerToken(req.headers.authorization);
      const payload = deps.tokenService.verifyAccessToken(token);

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
