import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository } from '../repositories/user.repository';
import { AuthResult, LoginInput, RegisterInput, SafeUser, UserRecord } from '../types/auth.types';
import { normalizeEmail } from '../utils/email';
import { ITokenService } from '../utils/jwt';
import { IPasswordHasher } from '../utils/password';

export function toSafeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  private readonly userRepository: IUserRepository;
  private readonly passwordHasher: IPasswordHasher;
  private readonly tokenService: ITokenService;

  constructor(
    userRepository: IUserRepository,
    passwordHasher: IPasswordHasher,
    tokenService: ITokenService,
  ) {
    this.userRepository = userRepository;
    this.passwordHasher = passwordHasher;
    this.tokenService = tokenService;
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    const existing = await this.userRepository.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    // Public registration is strictly restricted to the USER role.
    const createdUser = await this.userRepository.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
    });

    const accessToken = this.tokenService.signAccessToken({
      sub: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
    });

    return {
      user: toSafeUser(createdUser),
      accessToken,
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const accessToken = this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toSafeUser(user),
      accessToken,
    };
  }

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found', 'USER_NOT_FOUND');
    }

    return toSafeUser(user);
  }
}
