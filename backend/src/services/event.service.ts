import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { IEventRepository, UpdateEventRepoData } from '../repositories/event.repository';
import {
  CreateEventInput,
  EventRecord,
  EventStats,
  ListEventsParams,
  PaginatedResult,
  SearchEventsParams,
  UpdateEventInput,
} from '../types/event.types';

function normalizeEventCode(eventCode: string): string {
  return eventCode.trim().toUpperCase();
}

function normalizePrice(price: string | number): string {
  const numeric = typeof price === 'number' ? price : Number(price);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new ValidationError('Ticket price must be non-negative');
  }
  return numeric.toFixed(2);
}

export class EventService {
  private readonly eventRepository: IEventRepository;

  constructor(eventRepository: IEventRepository) {
    this.eventRepository = eventRepository;
  }

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    if (!Number.isInteger(input.totalSeats) || input.totalSeats <= 0) {
      throw new ValidationError('Total seats must be a positive integer');
    }

    const eventDate = new Date(input.eventDateTime);
    if (Number.isNaN(eventDate.getTime()) || eventDate <= new Date()) {
      throw new ValidationError('Event date/time must be a valid future timestamp');
    }

    const normalizedCode = normalizeEventCode(input.eventCode);
    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError('An event with this eventCode already exists', 'EVENT_CODE_EXISTS');
    }

    const normalizedPrice = normalizePrice(input.ticketPrice);

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      description: input.description.trim(),
      venue: input.venue.trim(),
      category: input.category,
      eventDateTime: eventDate,
      ticketPrice: normalizedPrice,
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
    });
  }

  async listUpcomingEvents(params: ListEventsParams): Promise<PaginatedResult<EventRecord>> {
    return this.eventRepository.findUpcoming({
      ...params,
      now: params.now ?? new Date(),
    });
  }

  async searchEvents(params: SearchEventsParams): Promise<PaginatedResult<EventRecord>> {
    if (params.fromDate && params.toDate && params.fromDate > params.toDate) {
      throw new ValidationError('fromDate cannot be later than toDate');
    }
    if (
      (params.minPrice !== undefined && params.minPrice < 0) ||
      (params.maxPrice !== undefined && params.maxPrice < 0)
    ) {
      throw new ValidationError('Price filters cannot be negative');
    }
    if (
      params.minPrice !== undefined &&
      params.maxPrice !== undefined &&
      params.minPrice > params.maxPrice
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    return this.eventRepository.search({
      ...params,
      now: params.now ?? new Date(),
    });
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return event;
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const repoData: UpdateEventRepoData = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = normalizeEventCode(input.eventCode);
      if (normalizedCode !== existing.eventCode) {
        const duplicate = await this.eventRepository.findByEventCode(normalizedCode);
        if (duplicate && duplicate.id !== id) {
          throw new ConflictError(
            'An event with this eventCode already exists',
            'EVENT_CODE_EXISTS',
          );
        }
      }
      repoData.eventCode = normalizedCode;
    }

    if (input.eventDateTime !== undefined) {
      const nextDate = new Date(input.eventDateTime);
      if (Number.isNaN(nextDate.getTime()) || nextDate <= new Date()) {
        throw new ValidationError('Updated event date/time must be in the future');
      }
      repoData.eventDateTime = nextDate;
    }

    if (input.ticketPrice !== undefined) {
      repoData.ticketPrice = normalizePrice(input.ticketPrice);
    }

    if (input.totalSeats !== undefined) {
      if (!Number.isInteger(input.totalSeats) || input.totalSeats <= 0) {
        throw new ValidationError('Total seats must be a positive integer');
      }
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new ConflictError(
          `Cannot reduce totalSeats below already booked seats (${String(bookedSeats)})`,
          'INVALID_SEAT_MODIFICATION',
        );
      }
      repoData.totalSeats = input.totalSeats;
      repoData.availableSeats = input.totalSeats - bookedSeats;
    }

    if (input.name !== undefined) repoData.name = input.name.trim();
    if (input.description !== undefined) repoData.description = input.description.trim();
    if (input.venue !== undefined) repoData.venue = input.venue.trim();
    if (input.category !== undefined) repoData.category = input.category;

    return this.eventRepository.update(id, repoData);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const hasBookings = await this.eventRepository.hasBookings(id);
    if (hasBookings) {
      throw new ConflictError(
        'Cannot delete an event with existing booking history',
        'EVENT_HAS_BOOKINGS',
      );
    }

    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new ValidationError('Additional seats must be a positive integer');
    }

    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    return updated;
  }

  async getAdminStats(): Promise<EventStats> {
    return this.eventRepository.getAdminStats(new Date());
  }
}
