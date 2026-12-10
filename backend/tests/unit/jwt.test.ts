import { UnauthorizedError } from '../../src/errors/AppError';
import { JwtTokenService } from '../../src/utils/jwt';

describe('JwtTokenService', () => {
  const secret = 'unit-test-jwt-secret-key-at-least-32-characters';
  const tokenService = new JwtTokenService(secret, '1h');

  it('signs and verifies a valid access token payload', () => {
    const token = tokenService.signAccessToken({
      sub: 'user-123',
      email: 'aryan@example.com',
      role: 'USER',
    });

    const decoded = tokenService.verifyAccessToken(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.email).toBe('aryan@example.com');
    expect(decoded.role).toBe('USER');
  });

  it('rejects an invalid or tampered token with UnauthorizedError', () => {
    expect(() => tokenService.verifyAccessToken('not.a.valid.jwt')).toThrow(UnauthorizedError);
  });

  it('rejects an expired token with TOKEN_EXPIRED code', () => {
    const expiredTokenService = new JwtTokenService(secret, '-10s');
    const expiredToken = expiredTokenService.signAccessToken({
      sub: 'user-123',
      email: 'aryan@example.com',
      role: 'USER',
    });

    try {
      tokenService.verifyAccessToken(expiredToken);
      fail('Expected verifyAccessToken to throw for expired token');
    } catch (error) {
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect((error as UnauthorizedError).code).toBe('TOKEN_EXPIRED');
    }
  });
});
