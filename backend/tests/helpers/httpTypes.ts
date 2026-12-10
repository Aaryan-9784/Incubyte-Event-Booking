import request from 'supertest';
import { AuthResult, SafeUser } from '../../src/types/auth.types';

export interface SuccessBody<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export function asSuccessBody<T>(response: request.Response): SuccessBody<T> {
  return response.body as SuccessBody<T>;
}

export function asErrorBody(response: request.Response): ErrorBody {
  return response.body as ErrorBody;
}

export type AuthSuccessBody = SuccessBody<AuthResult>;
export type ProfileSuccessBody = SuccessBody<{ user: SafeUser }>;
