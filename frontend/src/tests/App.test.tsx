import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth/authService';
import { bookingService } from '../services/bookings/bookingService';
import { eventService } from '../services/events/eventService';
import { MOCK_ADMIN, MOCK_USER, makeFutureEvent, renderWithProviders } from './testUtils';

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
    expect(screen.getAllByRole('link', { name: /^Login$/i }).length).toBeGreaterThanOrEqual(1);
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

  it('renders dedicated About page at /about distinct from Home', async () => {
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthorized'));
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 1,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/about'] });

    expect(
      await screen.findByRole('heading', {
        name: /Built for Reliable Event Discovery & Fair Ticketing/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /How We Protect Every Ticket Reservation/i }),
    ).toBeInTheDocument();
  });

  it('renders only Home, Explore Events, and My Bookings in navbar and opens profile dropdown', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_USER,
      csrfToken: 'csrf-user',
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

    const nav = await screen.findByRole('navigation', { name: /Primary navigation/i });
    expect(nav).toHaveTextContent('Home');
    expect(nav).toHaveTextContent('Explore Events');
    expect(nav).toHaveTextContent('My Bookings');
    expect(nav).not.toHaveTextContent('About Us');

    await user.click(screen.getByRole('button', { name: /profile menu/i }));
    const menu = screen.getByRole('menu', { name: /Profile options/i });
    expect(menu).toBeInTheDocument();
    expect(menu).toHaveTextContent(MOCK_USER.email);
    expect(menu).toHaveTextContent(MOCK_USER.role);
    expect(menu).not.toHaveTextContent('My Bookings');
    expect(screen.getByRole('menuitem', { name: /Logout/i })).toBeInTheDocument();
  });

  it('supports interactive category filtering on landing page and renders all key sections', async () => {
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
      items: [makeFutureEvent({ id: 'w-1', name: 'TDD Workshop Live', category: 'WORKSHOP' })],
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

    await screen.findByRole('heading', { name: /Featured Events/i });
    expect(screen.getByRole('heading', { name: /Why Choose Incubyte\?/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /How It Works/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Ready for Your Next Experience\?/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Workshop$/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(expect.objectContaining({ category: 'WORKSHOP' }));
    });
    expect(await screen.findByText('TDD Workshop Live')).toBeInTheDocument();
  });

  it('preserves return-to-event and ticket count across login during booking, and returns to / on logout', async () => {
    const user = userEvent.setup();
    const targetEvent = makeFutureEvent({ id: 'evt-42', name: 'Maroon Gala Night' });
    vi.spyOn(authService, 'getMe').mockRejectedValue(new Error('Unauthorized'));
    vi.spyOn(authService, 'login').mockResolvedValue({
      user: MOCK_USER,
      csrfToken: 'csrf-user',
    });
    const logoutSpy = vi.spyOn(authService, 'logout').mockResolvedValue(undefined);
    vi.spyOn(bookingService, 'getPaymentConfig').mockResolvedValue({
      enabled: false,
      provider: 'RAZORPAY',
      keyId: null,
      currency: 'INR',
    });
    vi.spyOn(eventService, 'getById').mockResolvedValue(targetEvent);
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [targetEvent],
      pagination: {
        page: 1,
        limit: 3,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: [`/events/${targetEvent.id}`] });

    await screen.findByRole('heading', { name: targetEvent.name });
    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));
    await user.click(screen.getByRole('button', { name: /Sign in to Book/i }));

    expect(
      await screen.findByRole('heading', { name: /Sign in to your account/i }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email address/i), 'aryan@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /^Sign in$/i }));

    await screen.findByRole('button', { name: /Confirm Booking/i });
    expect(screen.getByLabelText(/Number of tickets/i)).toHaveValue(2);

    await user.click(screen.getByRole('button', { name: /profile menu/i }));
    await user.click(screen.getByRole('menuitem', { name: /Logout/i }));

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByRole('heading', { name: /Discover Experiences\./i }),
    ).toBeInTheDocument();
  });

  it('allows ADMIN access to /admin and renders 404 Page Not Found for unknown routes', async () => {
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_ADMIN,
      csrfToken: 'csrf-admin',
    });
    vi.spyOn(eventService, 'getAdminStats').mockResolvedValue({
      totalEvents: 1,
      upcomingEvents: 1,
      totalSeats: 100,
      availableSeats: 50,
      confirmedBookings: 5,
    });
    vi.spyOn(eventService, 'listUpcoming').mockResolvedValue({
      items: [makeFutureEvent()],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });

    renderWithProviders(undefined, { initialEntries: ['/admin'] });
    expect(await screen.findByRole('heading', { name: /Admin Dashboard/i })).toBeInTheDocument();

    renderWithProviders(undefined, { initialEntries: ['/non-existent-page'] });
    expect(await screen.findByRole('heading', { name: /Page Not Found/i })).toBeInTheDocument();
  });
});
