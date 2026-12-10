import { CreateEventInput } from '../../src/types/event.types';

export function futureIsoDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

export function pastIsoDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

export function buildCreateEventInput(overrides: Partial<CreateEventInput> = {}): CreateEventInput {
  return {
    eventCode: 'CONF-2027-001',
    name: 'Craftsmanship Summit 2027',
    description: 'Annual software engineering craftsmanship conference with hands-on workshops.',
    venue: 'Bengaluru Convention Center',
    category: 'CONFERENCE',
    eventDateTime: futureIsoDate(30),
    ticketPrice: '499.50',
    totalSeats: 100,
    ...overrides,
  };
}
