import { createHash, randomBytes } from 'node:crypto';
import { AppError, ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError';
import { IPasswordResetRepository } from '../repositories/passwordReset.repository';
import { IUserRepository } from '../repositories/user.repository';
import {
  AuthResult,
  ForgotPasswordInput,
  ForgotPasswordResult,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SafeUser,
  UserRecord,
} from '../types/auth.types';
import { normalizeEmail } from '../utils/email';
import { ITokenService } from '../utils/jwt';
import { IMailer } from '../utils/mailer';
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

function hashResetToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export interface AuthServiceResetOptions {
  passwordResetRepository?: IPasswordResetRepository;
  mailer?: IMailer;
  resetBaseUrl?: string;
  resetTokenTtlMinutes?: number;
  includePreviewUrl?: boolean;
}

export class AuthService {
  private readonly userRepository: IUserRepository;
  private readonly passwordHasher: IPasswordHasher;
  private readonly tokenService: ITokenService;
  private readonly passwordResetRepository?: IPasswordResetRepository;
  private readonly mailer?: IMailer;
  private readonly resetBaseUrl: string;
  private readonly resetTokenTtlMinutes: number;
  private readonly includePreviewUrl: boolean;

  constructor(
    userRepository: IUserRepository,
    passwordHasher: IPasswordHasher,
    tokenService: ITokenService,
    resetOptions?: AuthServiceResetOptions,
  ) {
    this.userRepository = userRepository;
    this.passwordHasher = passwordHasher;
    this.tokenService = tokenService;
    this.passwordResetRepository = resetOptions?.passwordResetRepository;
    this.mailer = resetOptions?.mailer;
    this.resetBaseUrl = (resetOptions?.resetBaseUrl ?? 'http://localhost:5173').replace(/\/+$/, '');
    this.resetTokenTtlMinutes = resetOptions?.resetTokenTtlMinutes ?? 15;
    this.includePreviewUrl = resetOptions?.includePreviewUrl ?? false;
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

  async requestPasswordReset(input: ForgotPasswordInput): Promise<ForgotPasswordResult> {
    if (!this.passwordResetRepository || !this.mailer) {
      throw new AppError(
        'Password reset service is not configured',
        503,
        'PASSWORD_RESET_UNAVAILABLE',
      );
    }

    const normalizedEmail = normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      // Constant success shape prevents account enumeration
      return { requested: true };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + this.resetTokenTtlMinutes * 60 * 1000);

    await this.passwordResetRepository.createToken({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const resetUrl = `${this.resetBaseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    void this.mailer
      .sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
        expiresMinutes: this.resetTokenTtlMinutes,
      })
      .catch(() => {
        // Mailer implementations already log delivery failures without leaking credentials
      });

    if (this.includePreviewUrl) {
      return {
        requested: true,
        previewResetUrl: resetUrl,
      };
    }

    return { requested: true };
  }

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    if (!this.passwordResetRepository) {
      throw new AppError(
        'Password reset service is not configured',
        503,
        'PASSWORD_RESET_UNAVAILABLE',
      );
    }

    const tokenHash = hashResetToken(input.token.trim());
    const newPasswordHash = await this.passwordHasher.hash(input.password);

    const updated = await this.passwordResetRepository.consumeAndUpdatePassword({
      tokenHash,
      newPasswordHash,
      now: new Date(),
    });

    if (!updated) {
      throw new AppError(
        'Password reset token is invalid or expired',
        400,
        'INVALID_OR_EXPIRED_RESET_TOKEN',
      );
    }
  }
}
