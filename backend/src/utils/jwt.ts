import jwt, { JsonWebTokenError, SignOptions, TokenExpiredError } from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/AppError';
import { JwtTokenPayload } from '../types/auth.types';

export interface ITokenService {
  signAccessToken(payload: Omit<JwtTokenPayload, 'iat' | 'exp'>): string;
  verifyAccessToken(token: string): JwtTokenPayload;
}

export class JwtTokenService implements ITokenService {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor(secret: string, expiresIn: string) {
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  signAccessToken(payload: Omit<JwtTokenPayload, 'iat' | 'exp'>): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, this.secret, options);
  }

  verifyAccessToken(token: string): JwtTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded !== 'object') {
        throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
      }

      const raw = decoded as Record<string, unknown>;
      if (
        typeof raw.sub !== 'string' ||
        typeof raw.email !== 'string' ||
        (raw.role !== 'USER' && raw.role !== 'ADMIN')
      ) {
        throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
      }

      return {
        sub: raw.sub,
        email: raw.email,
        role: raw.role,
        ...(typeof raw.iat === 'number' ? { iat: raw.iat } : {}),
        ...(typeof raw.exp === 'number' ? { exp: raw.exp } : {}),
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      if (error instanceof TokenExpiredError) {
        throw new UnauthorizedError('Authentication token has expired', 'TOKEN_EXPIRED');
      }
      if (error instanceof JsonWebTokenError) {
        throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
      }
      throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
    }
  }
}
