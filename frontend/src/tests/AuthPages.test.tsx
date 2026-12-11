import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth/authService';
import { eventService } from '../services/events/eventService';
import { MOCK_USER, renderWithProviders } from './testUtils';

describe('Authentication Pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthenticated'));
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
  });

  it('validates registration form fields and password confirmation match', async () => {
    const user = userEvent.setup();
    renderWithProviders(undefined, { initialEntries: ['/register'] });

    await screen.findByRole('heading', { name: /Create your account/i });

    await user.type(screen.getByLabelText(/Full name/i), 'Aryan Patel');
    await user.type(screen.getByLabelText(/Email address/i), 'aryan@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/^Confirm password$/i), 'DifferentPass!');
    await user.click(screen.getByRole('button', { name: /Create account/i }));

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();
  });

  it('submits valid login credentials and displays invalid server error on failure', async () => {
    const user = userEvent.setup();
    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockRejectedValueOnce(new Error('Invalid email or password'))
      .mockResolvedValueOnce({ user: MOCK_USER, csrfToken: 'csrf-abc' });

    renderWithProviders(undefined, { initialEntries: ['/login'] });
    await screen.findByRole('heading', { name: /Sign in to your account/i });

    await user.type(screen.getByLabelText(/Email address/i), 'aryan@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid email or password/i);

    await user.clear(screen.getByLabelText(/^Password$/i));
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('navigates from login Forgot password link to /forgot-password and submits email', async () => {
    const user = userEvent.setup();
    const forgotSpy = vi.spyOn(authService, 'forgotPassword').mockResolvedValue({
      requested: true,
      previewResetUrl: 'http://localhost:5173/reset-password?token=demo-token-1234567890',
    });

    renderWithProviders(undefined, { initialEntries: ['/login'] });
    await screen.findByRole('heading', { name: /Sign in to your account/i });

    await user.click(screen.getByRole('link', { name: /Forgot password\?/i }));
    await screen.findByRole('heading', { name: /Forgot your password\?/i });

    await user.type(screen.getByLabelText(/Email address/i), 'aryan@example.com');
    await user.click(screen.getByRole('button', { name: /Send reset link/i }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith('aryan@example.com');
    });
    expect(await screen.findByText(/Check your email/i)).toBeInTheDocument();
  });

  it('validates password match on Reset Password page and submits new password', async () => {
    const user = userEvent.setup();
    const resetSpy = vi.spyOn(authService, 'resetPassword').mockResolvedValue({ reset: true });

    renderWithProviders(undefined, {
      initialEntries: ['/reset-password?token=valid-reset-token-1234567890'],
    });
    await screen.findByRole('heading', { name: /Set a new password/i });

    await user.type(screen.getByLabelText(/^New password$/i), 'NewStrongPass123!');
    await user.type(screen.getByLabelText(/^Confirm new password$/i), 'DifferentPass!');
    await user.click(screen.getByRole('button', { name: /Update password/i }));

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^Confirm new password$/i));
    await user.type(screen.getByLabelText(/^Confirm new password$/i), 'NewStrongPass123!');
    await user.click(screen.getByRole('button', { name: /Update password/i }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: 'valid-reset-token-1234567890',
        password: 'NewStrongPass123!',
      });
    });
    expect(await screen.findByText(/Password reset complete/i)).toBeInTheDocument();
  });
});
