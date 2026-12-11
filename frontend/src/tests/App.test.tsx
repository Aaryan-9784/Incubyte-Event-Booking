import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth/authService';
import { eventService } from '../services/events/eventService';
import { MOCK_USER, makeFutureEvent, renderWithProviders } from './testUtils';

describe('App routing & protected routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders upcoming events dashboard at /events', async () => {
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Not logged in'));
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/events'] });

    expect(
      await screen.findByRole('heading', { name: /Craftsmanship Conference 2027/i }),
    ).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /my-bookings to /login', async () => {
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthorized'));

    renderWithProviders(undefined, { initialEntries: ['/my-bookings'] });

    expect(
      await screen.findByRole('heading', { name: /Sign in to your account/i }),
    ).toBeInTheDocument();
  });

  it('shows Access Denied when a regular USER navigates to /admin', async () => {
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_USER,
      csrfToken: 'csrf-123',
    });

    renderWithProviders(undefined, { initialEntries: ['/admin'] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Access Denied/i })).toBeInTheDocument();
    });
    expect(screen.queryByRole('link', { name: /Admin Dashboard/i })).not.toBeInTheDocument();
  });

  it('renders public landing page at / with hero, featured events, and categories', async () => {
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthorized'));
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 3,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/'] });

    expect(
      await screen.findByRole('heading', { name: /Discover Experiences\./i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Craftsmanship Conference 2027/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /^Login$/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Explore Events/i }).length).toBeGreaterThanOrEqual(
      1,
    );
  });

  it('preserves authenticated session controls when visiting /', async () => {
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_USER,
      csrfToken: 'csrf-123',
    });
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 3,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/'] });

    expect(
      await screen.findByRole('heading', { name: /Discover Experiences\./i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View My Bookings/i })).toBeInTheDocument();
  });

  it('routes hero search submission from / to filtered /events catalog', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthorized'));
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 3,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const searchSpy = vi.spyOn(eventService, 'search').mockResolvedValue({
      items: [makeFutureEvent({ name: 'Jazz Evening Live' })],
      pagination: {
        page: 1,
        limit: 9,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/'] });

    await screen.findByRole('heading', { name: /Discover Experiences\./i });
    await user.type(screen.getByLabelText(/Search upcoming events/i), 'Jazz');
    await user.click(screen.getByRole('button', { name: /Search Events/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'Jazz' }));
    });
    expect(await screen.findByText('Jazz Evening Live')).toBeInTheDocument();
  });
});
