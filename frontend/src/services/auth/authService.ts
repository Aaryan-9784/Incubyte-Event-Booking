import { ApiSuccessResponse } from '../../types/api';
import {
  AuthPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  MePayload,
  RegisterCredentials,
  ResetPasswordCredentials,
  ResetPasswordPayload,
} from '../../types/auth';
import { apiClient, setCsrfToken } from '../api/apiClient';

export const authService = {
  async register(credentials: RegisterCredentials): Promise<AuthPayload> {
    const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>(
      '/auth/register',
      credentials,
    );
    setCsrfToken(response.data.data.csrfToken);
    return response.data.data;
  },

  async login(credentials: LoginCredentials): Promise<AuthPayload> {
    const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>(
      '/auth/login',
      credentials,
    );
    setCsrfToken(response.data.data.csrfToken);
    return response.data.data;
  },

  async getMe(): Promise<MePayload> {
    const response = await apiClient.get<ApiSuccessResponse<MePayload>>('/auth/me');
    setCsrfToken(response.data.data.csrfToken);
    return response.data.data;
  },

  async forgotPassword(email: string): Promise<ForgotPasswordPayload> {
    const response = await apiClient.post<ApiSuccessResponse<ForgotPasswordPayload>>(
      '/auth/forgot-password',
      { email },
    );
    return response.data.data;
  },

  async resetPassword(payload: ResetPasswordCredentials): Promise<ResetPasswordPayload> {
    const response = await apiClient.post<ApiSuccessResponse<ResetPasswordPayload>>(
      '/auth/reset-password',
      payload,
    );
    setCsrfToken(null);
    return response.data.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      setCsrfToken(null);
    }
  },
};
