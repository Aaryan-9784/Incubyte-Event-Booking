import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';
import { AuthService } from '../../src/services/auth.service';
import { JwtTokenService } from '../../src/utils/jwt';
import { BcryptPasswordHasher } from '../../src/utils/password';
import { ADMIN_USER_FIXTURE, SECOND_USER_INPUT, VALID_USER_INPUT } from '../fixtures/auth.fixtures';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

describe('AuthService', () => {
  let userRepository: InMemoryUserRepository;
  let passwordHasher: BcryptPasswordHasher;
  let tokenService: JwtTokenService;
  let authService: AuthService;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    passwordHasher = new BcryptPasswordHasher(4);
    tokenService = new JwtTokenService('unit-test-jwt-secret-key-at-least-32-characters', '1h');
    authService = new AuthService(userRepository, passwordHasher, tokenService);
  });

  describe('register', () => {
    it('registers a new USER, normalizes email, hashes password, and omits passwordHash', async () => {
      const result = await authService.register(VALID_USER_INPUT);

      expect(result.user.email).toBe('aryan.patel@example.com');
      expect(result.user.name).toBe('Aryan Patel');
      expect(result.user.role).toBe('USER');
      expect(result.accessToken).toEqual(expect.any(String));
      expect('passwordHash' in result.user).toBe(false);

      const stored = await userRepository.findByEmail('aryan.patel@example.com');
      expect(stored).not.toBeNull();
      expect(stored?.passwordHash).not.toBe(VALID_USER_INPUT.password);
      await expect(
        passwordHasher.compare(VALID_USER_INPUT.password, stored?.passwordHash ?? ''),
      ).resolves.toBe(true);
    });

    it('rejects duplicate email regardless of casing', async () => {
      await authService.register(VALID_USER_INPUT);

      await expect(
        authService.register({
          ...VALID_USER_INPUT,
          email: 'ARYAN.PATEL@example.com',
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register(SECOND_USER_INPUT);
    });

    it('logs in with valid credentials and returns safe user + JWT', async () => {
      const result = await authService.login({
        email: 'PRIYA@EXAMPLE.COM',
        password: SECOND_USER_INPUT.password,
      });

      expect(result.user.email).toBe('priya@example.com');
      expect('passwordHash' in result.user).toBe(false);
      const decoded = tokenService.verifyAccessToken(result.accessToken);
      expect(decoded.sub).toBe(result.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('rejects wrong password with UnauthorizedError', async () => {
      await expect(
        authService.login({
          email: SECOND_USER_INPUT.email,
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rejects unknown email with UnauthorizedError', async () => {
      await expect(
        authService.login({
          email: 'unknown@example.com',
          password: SECOND_USER_INPUT.password,
        }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('getProfile', () => {
    it('returns safe profile for an existing user', async () => {
      const hash = await passwordHasher.hash(ADMIN_USER_FIXTURE.password);
      userRepository.seed({
        id: ADMIN_USER_FIXTURE.id,
        name: ADMIN_USER_FIXTURE.name,
        email: ADMIN_USER_FIXTURE.email,
        passwordHash: hash,
        role: 'ADMIN',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const profile = await authService.getProfile(ADMIN_USER_FIXTURE.id);
      expect(profile.id).toBe(ADMIN_USER_FIXTURE.id);
      expect(profile.role).toBe('ADMIN');
      expect('passwordHash' in profile).toBe(false);
    });
  });
});
