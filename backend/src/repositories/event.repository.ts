import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../errors/AppError';
import {
  EventCategory,
  EventRecord,
  EventStats,
  ListEventsParams,
  PaginatedResult,
  SearchEventsParams,
} from '../types/event.types';

export interface CreateEventRepoData {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDateTime: Date;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
}

export interface UpdateEventRepoData {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: EventCategory;
  eventDateTime?: Date;
  ticketPrice?: string;
  totalSeats?: number;
  availableSeats?: number;
}

export interface IEventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findUpcoming(params: ListEventsParams): Promise<PaginatedResult<EventRecord>>;
  search(params: SearchEventsParams): Promise<PaginatedResult<EventRecord>>;
  create(data: CreateEventRepoData): Promise<EventRecord>;
  update(id: string, data: UpdateEventRepoData): Promise<EventRecord>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
  hasBookings(eventId: string): Promise<boolean>;
  countConfirmedBookings(eventId: string): Promise<number>;
  getAdminStats(now: Date): Promise<EventStats>;
}

export function mapPrismaEvent(event: PrismaEvent): EventRecord {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    eventDateTime: event.eventDateTime,
    ticketPrice: event.ticketPrice.toFixed(2),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

function buildPaginationMeta(page: number, limit: number, totalItems: number) {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages && totalItems > 0,
    hasPreviousPage: page > 1,
  };
}

export class PrismaEventRepository implements IEventRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findById(id: string): Promise<EventRecord | null> {
    const found = await this.prisma.event.findUnique({ where: { id } });
    return found ? mapPrismaEvent(found) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const found = await this.prisma.event.findUnique({ where: { eventCode } });
    return found ? mapPrismaEvent(found) : null;
  }

  async findUpcoming(params: ListEventsParams): Promise<PaginatedResult<EventRecord>> {
    const now = params.now ?? new Date();
    const where: Prisma.EventWhereInput = {
      eventDateTime: { gt: now },
    };

    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { [params.sortBy]: params.order },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: rows.map(mapPrismaEvent),
      pagination: buildPaginationMeta(params.page, params.limit, totalItems),
    };
  }

  async search(params: SearchEventsParams): Promise<PaginatedResult<EventRecord>> {
    const now = params.now ?? new Date();
    const andConditions: Prisma.EventWhereInput[] = [];

    if (!params.includePast) {
      andConditions.push({ eventDateTime: { gt: now } });
    }
    if (params.name) {
      andConditions.push({ name: { contains: params.name, mode: 'insensitive' } });
    }
    if (params.venue) {
      andConditions.push({ venue: { contains: params.venue, mode: 'insensitive' } });
    }
    if (params.category) {
      andConditions.push({ category: params.category });
    }
    if (params.fromDate) {
      andConditions.push({ eventDateTime: { gte: params.fromDate } });
    }
    if (params.toDate) {
      andConditions.push({ eventDateTime: { lte: params.toDate } });
    }
    if (params.minPrice !== undefined) {
      andConditions.push({ ticketPrice: { gte: new Prisma.Decimal(params.minPrice.toFixed(2)) } });
    }
    if (params.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: { lte: new Prisma.Decimal(params.maxPrice.toFixed(2)) } });
    }
    if (params.availableOnly) {
      andConditions.push({ availableSeats: { gt: 0 } });
    }

    const where: Prisma.EventWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: { [params.sortBy]: params.order },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: rows.map(mapPrismaEvent),
      pagination: buildPaginationMeta(params.page, params.limit, totalItems),
    };
  }

  async create(data: CreateEventRepoData): Promise<EventRecord> {
    const created = await this.prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        description: data.description,
        venue: data.venue,
        category: data.category,
        eventDateTime: data.eventDateTime,
        ticketPrice: new Prisma.Decimal(data.ticketPrice),
        totalSeats: data.totalSeats,
        availableSeats: data.availableSeats,
      },
    });
    return mapPrismaEvent(created);
  }

  async update(id: string, data: UpdateEventRepoData): Promise<EventRecord> {
    return this.prisma.$transaction(
      async (tx) => {
        const lockedRows = await tx.$queryRaw<
          Array<{ id: string; total_seats: number; available_seats: number }>
        >`
        SELECT id, total_seats, available_seats
        FROM events
        WHERE id = ${id}::uuid
        FOR UPDATE
      `;

        if (lockedRows.length === 0) {
          throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
        }

        let nextAvailableSeats = data.availableSeats;
        if (data.totalSeats !== undefined) {
          const current = lockedRows[0];
          const bookedSeats = current.total_seats - current.available_seats;
          if (data.totalSeats < bookedSeats) {
            throw new ConflictError(
              `Cannot reduce totalSeats below already booked seats (${String(bookedSeats)})`,
              'INVALID_SEAT_MODIFICATION',
            );
          }
          nextAvailableSeats = data.totalSeats - bookedSeats;
        }

        const updated = await tx.event.update({
          where: { id },
          data: {
            ...(data.eventCode !== undefined ? { eventCode: data.eventCode } : {}),
            ...(data.name !== undefined ? { name: data.name } : {}),
            ...(data.description !== undefined ? { description: data.description } : {}),
            ...(data.venue !== undefined ? { venue: data.venue } : {}),
            ...(data.category !== undefined ? { category: data.category } : {}),
            ...(data.eventDateTime !== undefined ? { eventDateTime: data.eventDateTime } : {}),
            ...(data.ticketPrice !== undefined
              ? { ticketPrice: new Prisma.Decimal(data.ticketPrice) }
              : {}),
            ...(data.totalSeats !== undefined ? { totalSeats: data.totalSeats } : {}),
            ...(nextAvailableSeats !== undefined ? { availableSeats: nextAvailableSeats } : {}),
          },
        });
        return mapPrismaEvent(updated);
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          totalSeats: { increment: seats },
          availableSeats: { increment: seats },
        },
      });
      return mapPrismaEvent(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  async hasBookings(eventId: string): Promise<boolean> {
    const found = await this.prisma.booking.findFirst({
      where: { eventId },
      select: { id: true },
    });
    return found !== null;
  }

  async countConfirmedBookings(eventId: string): Promise<number> {
    return this.prisma.booking.count({
      where: { eventId, status: 'CONFIRMED' },
    });
  }

  async getAdminStats(now: Date): Promise<EventStats> {
    const [totalEvents, upcomingEvents, seatAggregate, confirmedBookings] =
      await this.prisma.$transaction([
        this.prisma.event.count(),
        this.prisma.event.count({ where: { eventDateTime: { gt: now } } }),
        this.prisma.event.aggregate({
          _sum: {
            totalSeats: true,
            availableSeats: true,
          },
        }),
        this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      ]);

    return {
      totalEvents,
      upcomingEvents,
      totalSeats: seatAggregate._sum.totalSeats ?? 0,
      availableSeats: seatAggregate._sum.availableSeats ?? 0,
      confirmedBookings,
    };
  }
}
