import { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { LoginBodyDto, RegisterBodyDto } from '../validators/auth.validator';

export class AuthController {
  private readonly authService: AuthService;

  constructor(authService: AuthService) {
    this.authService = authService;
  }

  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterBodyDto;
    const result = await this.authService.register(body);
    sendSuccess(res, 201, result, 'User registered successfully');
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LoginBodyDto;
    const result = await this.authService.login(body);
    sendSuccess(res, 200, result, 'Login successful');
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
    }

    const user = await this.authService.getProfile(req.user.id);
    sendSuccess(res, 200, { user });
  });
}
