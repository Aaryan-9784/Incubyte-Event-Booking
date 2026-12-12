import axios, { AxiosError } from 'axios';
import { ApiErrorResponse } from '../../types/api';

export function resolveApiBaseUrl(rawUrl: string | undefined): string {
  const candidate = rawUrl?.trim() || 'http://localhost:5000/api';
  const trimmed = candidate.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const baseURL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL as string | undefined);

// In-memory CSRF token only (never persisted to localStorage)
let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toUpperCase();
  if (inMemoryCsrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    config.headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }
  return config;
});

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse>;
    const payload = axiosError.response?.data as Partial<ApiErrorResponse> | undefined;
    if (payload?.error?.details && payload.error.details.length > 0) {
      return payload.error.details.map((d) => d.message).join('. ');
    }
    if (payload?.message) {
      return payload.message;
    }
    if (payload?.error?.message) {
      return payload.error.message;
    }
    if (axiosError.message) {
      return axiosError.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
