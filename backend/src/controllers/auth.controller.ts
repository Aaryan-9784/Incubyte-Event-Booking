import { Request, Response } from 'express';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/AppError';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  clearAuthCookies,
  CSRF_TOKEN_COOKIE,
  generateCsrfToken,
  parseCookies,
  setAuthCookies,
  setCsrfCookie,
} from '../utils/cookies';
import {
  ForgotPasswordBodyDto,
  LoginBodyDto,
  RegisterBodyDto,
  ResetPasswordBodyDto,
} from '../validators/auth.validator';

export class AuthController {
  private readonly authService: AuthService;

  constructor(authService: AuthService) {
    this.authService = authService;
  }

  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterBodyDto;
    const result = await this.authService.register(body);
    const csrfToken = generateCsrfToken();
    setAuthCookies(res, result.accessToken, csrfToken, env.NODE_ENV === 'production');
    sendSuccess(res, 201, { ...result, csrfToken }, 'User registered successfully');
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LoginBodyDto;
    const result = await this.authService.login(body);
    const csrfToken = generateCsrfToken();
    setAuthCookies(res, result.accessToken, csrfToken, env.NODE_ENV === 'production');
    sendSuccess(res, 200, { ...result, csrfToken }, 'Login successful');
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const user = await this.authService.getProfile(req.user.id);
    const cookies = parseCookies(req.headers.cookie);
    let csrfToken = cookies[CSRF_TOKEN_COOKIE];
    if (!csrfToken) {
      csrfToken = generateCsrfToken();
      setCsrfCookie(res, csrfToken, env.NODE_ENV === 'production');
    }
    sendSuccess(res, 200, { user, csrfToken });
  });

  logout = asyncHandler((_req: Request, res: Response): Promise<void> => {
    clearAuthCookies(res, env.NODE_ENV === 'production');
    sendSuccess(res, 200, { loggedOut: true }, 'Logged out successfully');
    return Promise.resolve();
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ForgotPasswordBodyDto;
    const result = await this.authService.requestPasswordReset(body);
    sendSuccess(
      res,
      200,
      result,
      'If an account exists for that email, a password reset link has been sent.',
    );
  });

  resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ResetPasswordBodyDto;
    await this.authService.resetPassword(body);
    clearAuthCookies(res, env.NODE_ENV === 'production');
    sendSuccess(
      res,
      200,
      { reset: true },
      'Password reset successful. You can now sign in with your new password.',
    );
  });
}
