import { CreateEventInput, EventRecord } from '../../src/types/event.types';

export function sortEvents(
  items: EventRecord[],
  sortBy: 'eventDateTime' | 'ticketPrice' | 'name' | 'createdAt',
  order: 'asc' | 'desc',
): EventRecord[] {
  const factor = order === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (sortBy === 'eventDateTime') {
      return (a.eventDateTime.getTime() - b.eventDateTime.getTime()) * factor;
    }
    if (sortBy === 'createdAt') {
      return (a.createdAt.getTime() - b.createdAt.getTime()) * factor;
    }
    if (sortBy === 'ticketPrice') {
      return (Number(a.ticketPrice) - Number(b.ticketPrice)) * factor;
    }
    return a.name.localeCompare(b.name) * factor;
  });
}

export type InMemoryCreateEventRecord = CreateEventInput & { id?: string; availableSeats?: number };
