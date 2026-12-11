import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/auth/authService';
import { eventService } from '../services/events/eventService';
import { MOCK_ADMIN, makeFutureEvent, renderWithProviders } from './testUtils';

describe('Admin Dashboard & Event Form', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      user: MOCK_ADMIN,
      csrfToken: 'csrf-admin',
    });
  });

  it('displays overview metrics and upcoming events on Admin Dashboard', async () => {
    vi.spyOn(eventService, 'getAdminStats').mockResolvedValue({
      totalEvents: 4,
      upcomingEvents: 3,
      totalSeats: 500,
      availableSeats: 320,
      confirmedBookings: 18,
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
    expect(await screen.findByText('320')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
    expect(screen.getByText('Craftsmanship Conference 2027')).toBeInTheDocument();
  });

  it('validates and submits new event form', async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(eventService, 'create').mockResolvedValue(makeFutureEvent());
    vi.spyOn(eventService, 'search').mockResolvedValue({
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

    renderWithProviders(undefined, { initialEntries: ['/admin/events/new'] });

    await screen.findByRole('heading', { name: /Create New Event/i });

    await user.type(screen.getByLabelText(/Event Code/i), 'DEV-CONF-2027');
    await user.type(screen.getByLabelText(/Event Name/i), 'Dev Craft Conference');
    await user.type(
      screen.getByLabelText(/Description/i),
      'Annual software craftsmanship conference with workshops.',
    );
    await user.type(screen.getByLabelText(/Venue/i), 'Pune Tech Hub');
    await user.type(screen.getByLabelText(/Date & Time/i), '2027-06-15T10:30');
    await user.clear(screen.getByLabelText(/Ticket Price/i));
    await user.type(screen.getByLabelText(/Ticket Price/i), '750.00');
    await user.clear(screen.getByLabelText(/Total Seats/i));
    await user.type(screen.getByLabelText(/Total Seats/i), '120');

    await user.click(screen.getByRole('button', { name: /^Create Event$/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('supports editing an event, adding seats, and deleting an event with confirmation', async () => {
    const user = userEvent.setup();
    const existing = makeFutureEvent();

    vi.spyOn(eventService, 'search').mockResolvedValue({
      items: [existing],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const addSeatsSpy = vi.spyOn(eventService, 'addSeats').mockResolvedValue({
      ...existing,
      totalSeats: 125,
      availableSeats: 50,
    });
    const deleteSpy = vi.spyOn(eventService, 'delete').mockResolvedValue(undefined);

    renderWithProviders(undefined, { initialEntries: ['/admin/events'] });

    await screen.findByText(existing.name);

    await user.click(screen.getByRole('button', { name: /Add Seats/i }));
    const addSeatsDialog = await screen.findByRole('dialog');
    await user.click(within(addSeatsDialog).getByRole('button', { name: /^Add Seats$/i }));

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith(existing.id, 25);
    });

    await user.click(screen.getByRole('button', { name: `Delete ${existing.name}` }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Delete Event/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(existing.id);
    });
  });

  it('omits eventDateTime when editing a started event without changing date, and includes it when changed', async () => {
    const user = userEvent.setup();
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const startedEvent = makeFutureEvent({
      id: '22222222-2222-4222-8222-222222222222',
      eventDateTime: pastDate,
    });

    vi.spyOn(eventService, 'getById').mockResolvedValue(startedEvent);
    vi.spyOn(eventService, 'search').mockResolvedValue({
      items: [startedEvent],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const updateSpy = vi.spyOn(eventService, 'update').mockResolvedValue({
      ...startedEvent,
      name: 'Updated Started Event',
    });

    renderWithProviders(undefined, { initialEntries: [`/admin/events/${startedEvent.id}/edit`] });

    const nameInput = await screen.findByLabelText(/Event Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Started Event');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });
    const firstPayload = updateSpy.mock.calls[0][1];
    expect(firstPayload.name).toBe('Updated Started Event');
    expect('eventDateTime' in firstPayload).toBe(false);
  });

  it('includes eventDateTime on update when the user explicitly modifies the event date', async () => {
    const user = userEvent.setup();
    const existing = makeFutureEvent();

    vi.spyOn(eventService, 'getById').mockResolvedValue(existing);
    vi.spyOn(eventService, 'search').mockResolvedValue({
      items: [existing],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const updateSpy = vi.spyOn(eventService, 'update').mockResolvedValue(existing);

    renderWithProviders(undefined, { initialEntries: [`/admin/events/${existing.id}/edit`] });
    const dateInput = await screen.findByLabelText(/Date & Time/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2028-03-10T14:00');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledTimes(1);
    });
    const payload = updateSpy.mock.calls[0][1];
    expect(payload.eventDateTime).toEqual(expect.any(String));
  });
});
