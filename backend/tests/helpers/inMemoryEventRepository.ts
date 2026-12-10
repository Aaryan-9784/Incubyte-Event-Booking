import { randomUUID } from 'node:crypto';
import { ConflictError, NotFoundError } from '../../src/errors/AppError';
import {
  CreateEventRepoData,
  IEventRepository,
  UpdateEventRepoData,
} from '../../src/repositories/event.repository';
import {
  EventRecord,
  EventStats,
  ListEventsParams,
  PaginatedResult,
  SearchEventsParams,
} from '../../src/types/event.types';
import { sortEvents } from './eventTestHelpers';

export class InMemoryEventRepository implements IEventRepository {
  private events: EventRecord[] = [];
  private bookingCountsByEvent = new Map<string, { total: number; confirmed: number }>();

  findById(id: string): Promise<EventRecord | null> {
    const found = this.events.find((event) => event.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const found = this.events.find((event) => event.eventCode === eventCode);
    return Promise.resolve(found ? { ...found } : null);
  }

  findUpcoming(params: ListEventsParams): Promise<PaginatedResult<EventRecord>> {
    const now = params.now ?? new Date();
    const upcoming = this.events.filter((event) => event.eventDateTime > now);
    const sorted = sortEvents(upcoming, params.sortBy, params.order);
    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));
    const offset = (params.page - 1) * params.limit;
    const items = sorted.slice(offset, offset + params.limit).map((e) => ({ ...e }));

    return Promise.resolve({
      items,
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems,
        totalPages,
        hasNextPage: params.page < totalPages && totalItems > 0,
        hasPreviousPage: params.page > 1,
      },
    });
  }

  search(params: SearchEventsParams): Promise<PaginatedResult<EventRecord>> {
    const now = params.now ?? new Date();
    const filtered = this.events.filter((event) => {
      if (!params.includePast && event.eventDateTime <= now) return false;
      if (params.name && !event.name.toLowerCase().includes(params.name.toLowerCase()))
        return false;
      if (params.venue && !event.venue.toLowerCase().includes(params.venue.toLowerCase())) {
        return false;
      }
      if (params.category && event.category !== params.category) return false;
      if (params.fromDate && event.eventDateTime < params.fromDate) return false;
      if (params.toDate && event.eventDateTime > params.toDate) return false;
      if (params.minPrice !== undefined && Number(event.ticketPrice) < params.minPrice) {
        return false;
      }
      if (params.maxPrice !== undefined && Number(event.ticketPrice) > params.maxPrice) {
        return false;
      }
      if (params.availableOnly && event.availableSeats <= 0) return false;
      return true;
    });

    const sorted = sortEvents(filtered, params.sortBy, params.order);
    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));
    const offset = (params.page - 1) * params.limit;
    const items = sorted.slice(offset, offset + params.limit).map((e) => ({ ...e }));

    return Promise.resolve({
      items,
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems,
        totalPages,
        hasNextPage: params.page < totalPages && totalItems > 0,
        hasPreviousPage: params.page > 1,
      },
    });
  }

  create(data: CreateEventRepoData): Promise<EventRecord> {
    const now = new Date();
    const record: EventRecord = {
      id: randomUUID(),
      eventCode: data.eventCode,
      name: data.name,
      description: data.description,
      venue: data.venue,
      category: data.category,
      eventDateTime: data.eventDateTime,
      ticketPrice: data.ticketPrice,
      totalSeats: data.totalSeats,
      availableSeats: data.availableSeats,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(record);
    return Promise.resolve({ ...record });
  }

  update(id: string, data: UpdateEventRepoData): Promise<EventRecord> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    const current = this.events[index];
    let nextAvailableSeats = current.availableSeats;
    if (data.totalSeats !== undefined) {
      const bookedSeats = current.totalSeats - current.availableSeats;
      if (data.totalSeats < bookedSeats) {
        throw new ConflictError(
          `Cannot reduce totalSeats below already booked seats (${String(bookedSeats)})`,
          'INVALID_SEAT_MODIFICATION',
        );
      }
      nextAvailableSeats = data.totalSeats - bookedSeats;
    } else if (data.availableSeats !== undefined) {
      nextAvailableSeats = data.availableSeats;
    }

    const updated: EventRecord = {
      ...current,
      ...data,
      availableSeats: nextAvailableSeats,
      updatedAt: new Date(),
    };
    this.events[index] = updated;
    return Promise.resolve({ ...updated });
  }

  delete(id: string): Promise<void> {
    this.events = this.events.filter((event) => event.id !== id);
    return Promise.resolve();
  }

  addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) return Promise.resolve(null);
    const current = this.events[index];
    const updated: EventRecord = {
      ...current,
      totalSeats: current.totalSeats + seats,
      availableSeats: current.availableSeats + seats,
      updatedAt: new Date(),
    };
    this.events[index] = updated;
    return Promise.resolve({ ...updated });
  }

  hasBookings(eventId: string): Promise<boolean> {
    const counts = this.bookingCountsByEvent.get(eventId);
    return Promise.resolve((counts?.total ?? 0) > 0);
  }

  countConfirmedBookings(eventId: string): Promise<number> {
    const counts = this.bookingCountsByEvent.get(eventId);
    return Promise.resolve(counts?.confirmed ?? 0);
  }

  getAdminStats(now: Date): Promise<EventStats> {
    const totalEvents = this.events.length;
    const upcomingEvents = this.events.filter((e) => e.eventDateTime > now).length;
    const totalSeats = this.events.reduce((sum, e) => sum + e.totalSeats, 0);
    const availableSeats = this.events.reduce((sum, e) => sum + e.availableSeats, 0);
    let confirmedBookings = 0;
    for (const c of this.bookingCountsByEvent.values()) {
      confirmedBookings += c.confirmed;
    }
    return Promise.resolve({
      totalEvents,
      upcomingEvents,
      totalSeats,
      availableSeats,
      confirmedBookings,
    });
  }

  seedEvent(event: EventRecord): void {
    this.events.push({ ...event });
  }

  setBookingCounts(eventId: string, total: number, confirmed: number): void {
    this.bookingCountsByEvent.set(eventId, { total, confirmed });
  }

  getAllInternal(): EventRecord[] {
    return this.events;
  }
}
