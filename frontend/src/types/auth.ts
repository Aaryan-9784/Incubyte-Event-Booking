export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthPayload {
  user: User;
  csrfToken: string;
}

export interface MePayload {
  user: User;
  csrfToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  requested: boolean;
  previewResetUrl?: string;
}

export interface ResetPasswordCredentials {
  token: string;
  password: string;
}

export interface ResetPasswordPayload {
  reset: boolean;
}
