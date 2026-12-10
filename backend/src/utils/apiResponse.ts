import { Response } from 'express';

export interface SuccessEnvelope {
  success: true;
  message?: string;
  data: unknown;
}

export function sendSuccess(
  res: Response,
  statusCode: number,
  data: unknown,
  message?: string,
): Response {
  const payload: SuccessEnvelope = {
    success: true,
    ...(message !== undefined ? { message } : {}),
    data,
  };

  return res.status(statusCode).json(payload);
}
