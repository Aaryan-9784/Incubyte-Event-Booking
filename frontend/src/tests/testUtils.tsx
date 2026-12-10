import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRouter } from '../routes/AppRouter';
import { User } from '../types/auth';
import { EventItem } from '../types/event';

export function renderWithProviders(
  ui?: ReactNode,
  { initialEntries = ['/events'] }: { initialEntries?: string[] } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui ?? <AppRouter />}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

export const MOCK_USER: User = {
  id: 'u-1',
  name: 'Aryan Patel',
  email: 'aryan@example.com',
  role: 'USER',
  createdAt: new Date().toISOString(),
};

export const MOCK_ADMIN: User = {
  id: 'a-1',
  name: 'Admin User',
  email: 'admin@incubyte.dev',
  role: 'ADMIN',
  createdAt: new Date().toISOString(),
};

export function makeFutureEvent(overrides: Partial<EventItem> = {}): EventItem {
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
  return {
    id: '11111111-1111-4111-8111-111111111111',
    eventCode: 'CONF-2027-01',
    name: 'Craftsmanship Conference 2027',
    description: 'Deep-dive software engineering craftsmanship conference.',
    venue: 'Bengaluru Arena',
    category: 'CONFERENCE',
    eventDateTime: futureDate,
    ticketPrice: '500.00',
    totalSeats: 100,
    availableSeats: 25,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}
