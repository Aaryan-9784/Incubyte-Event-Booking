import { randomUUID } from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '../../src/errors/AppError';
import { EventService } from '../../src/services/event.service';
import { buildCreateEventInput, futureIsoDate, pastIsoDate } from '../fixtures/event.fixtures';
import { InMemoryEventRepository } from '../helpers/inMemoryEventRepository';

describe('EventService', () => {
  let eventRepository: InMemoryEventRepository;
  let eventService: EventService;

  beforeEach(() => {
    eventRepository = new InMemoryEventRepository();
    eventService = new EventService(eventRepository);
  });

  describe('createEvent', () => {
    it('creates an event with normalized eventCode and availableSeats equal to totalSeats', async () => {
      const created = await eventService.createEvent(
        buildCreateEventInput({ eventCode: ' conf-2027-01 ', ticketPrice: '499.5' }),
      );

      expect(created.eventCode).toBe('CONF-2027-01');
      expect(created.totalSeats).toBe(100);
      expect(created.availableSeats).toBe(100);
      expect(created.ticketPrice).toBe('499.50');
    });

    it('rejects duplicate event codes regardless of case', async () => {
      await eventService.createEvent(buildCreateEventInput({ eventCode: 'EVT-100' }));

      await expect(
        eventService.createEvent(buildCreateEventInput({ eventCode: 'evt-100' })),
      ).rejects.toThrow(ConflictError);
    });

    it('rejects events scheduled in the past', async () => {
      await expect(
        eventService.createEvent(buildCreateEventInput({ eventDateTime: pastIsoDate(1) })),
      ).rejects.toThrow(ValidationError);
    });

    it('rejects negative ticket prices or non-positive totalSeats', async () => {
      await expect(
        eventService.createEvent(buildCreateEventInput({ ticketPrice: '-10.00' })),
      ).rejects.toThrow(ValidationError);

      await expect(
        eventService.createEvent(buildCreateEventInput({ totalSeats: 0 })),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('listUpcomingEvents', () => {
    it('returns only upcoming events sorted ascending with pagination metadata', async () => {
      eventRepository.seedEvent({
        id: randomUUID(),
        eventCode: 'PAST-1',
        name: 'Past Event',
        description: 'Already started event.',
        venue: 'Old Hall',
        category: 'SEMINAR',
        eventDateTime: new Date(pastIsoDate(2)),
        ticketPrice: '100.00',
        totalSeats: 50,
        availableSeats: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await eventService.createEvent(
        buildCreateEventInput({
          eventCode: 'FUT-2',
          name: 'Second',
          eventDateTime: futureIsoDate(20),
        }),
      );
      await eventService.createEvent(
        buildCreateEventInput({
          eventCode: 'FUT-1',
          name: 'First',
          eventDateTime: futureIsoDate(5),
        }),
      );

      const result = await eventService.listUpcomingEvents({
        page: 1,
        limit: 10,
        sortBy: 'eventDateTime',
        order: 'asc',
      });

      expect(result.items).toHaveLength(2);
      expect(result.items.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);
      expect(result.pagination.totalItems).toBe(2);
      expect(result.pagination.totalPages).toBe(1);
    });
  });

  describe('searchEvents', () => {
    beforeEach(async () => {
      await eventService.createEvent(
        buildCreateEventInput({
          eventCode: 'ROCK-1',
          name: 'Indie Music Night',
          venue: 'Mumbai Arena',
          category: 'CONCERT',
          ticketPrice: '500.00',
          eventDateTime: futureIsoDate(10),
        }),
      );
      await eventService.createEvent(
        buildCreateEventInput({
          eventCode: 'WORK-1',
          name: 'TypeScript Craft Workshop',
          venue: 'Pune Hub',
          category: 'WORKSHOP',
          ticketPrice: '1500.00',
          eventDateTime: futureIsoDate(25),
        }),
      );
    });

    it('filters by case-insensitive name, category, and price range', async () => {
      const result = await eventService.searchEvents({
        name: 'music',
        category: 'CONCERT',
        minPrice: 100,
        maxPrice: 1000,
        page: 1,
        limit: 10,
        sortBy: 'eventDateTime',
        order: 'asc',
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].eventCode).toBe('ROCK-1');
    });

    it('rejects invalid date range or minPrice > maxPrice', async () => {
      await expect(
        eventService.searchEvents({
          fromDate: new Date(futureIsoDate(20)),
          toDate: new Date(futureIsoDate(5)),
          page: 1,
          limit: 10,
          sortBy: 'eventDateTime',
          order: 'asc',
        }),
      ).rejects.toThrow(ValidationError);

      await expect(
        eventService.searchEvents({
          minPrice: 900,
          maxPrice: 200,
          page: 1,
          limit: 10,
          sortBy: 'eventDateTime',
          order: 'asc',
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('updateEvent', () => {
    it('preserves existing booked seats when increasing totalSeats', async () => {
      const eventId = randomUUID();
      eventRepository.seedEvent({
        id: eventId,
        eventCode: 'EVT-UPD',
        name: 'Original Name',
        description: 'Original description text for event.',
        venue: 'Delhi',
        category: 'CONFERENCE',
        eventDateTime: new Date(futureIsoDate(15)),
        ticketPrice: '300.00',
        totalSeats: 100,
        availableSeats: 20, // 80 already booked
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      eventRepository.setBookingCounts(eventId, 1, 1);

      const updated = await eventService.updateEvent(eventId, { totalSeats: 150 });
      expect(updated.totalSeats).toBe(150);
      expect(updated.availableSeats).toBe(70);
    });

    it('rejects reducing totalSeats below already booked seats', async () => {
      const eventId = randomUUID();
      eventRepository.seedEvent({
        id: eventId,
        eventCode: 'EVT-LOW',
        name: 'Booked Event',
        description: 'Original description text for event.',
        venue: 'Delhi',
        category: 'CONFERENCE',
        eventDateTime: new Date(futureIsoDate(15)),
        ticketPrice: '300.00',
        totalSeats: 100,
        availableSeats: 20, // 80 booked
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(eventService.updateEvent(eventId, { totalSeats: 50 })).rejects.toThrow(
        ConflictError,
      );
    });

    it('throws NotFoundError for unknown event ID', async () => {
      await expect(eventService.updateEvent(randomUUID(), { name: 'New Name' })).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('deleteEvent', () => {
    it('deletes an event that has no booking history', async () => {
      const created = await eventService.createEvent(buildCreateEventInput());
      await eventService.deleteEvent(created.id);

      await expect(eventService.getEventById(created.id)).rejects.toThrow(NotFoundError);
    });

    it('prevents deleting an event with existing booking history', async () => {
      const created = await eventService.createEvent(buildCreateEventInput());
      eventRepository.setBookingCounts(created.id, 1, 1);

      await expect(eventService.deleteEvent(created.id)).rejects.toThrow(ConflictError);
    });
  });

  describe('addSeats', () => {
    it('atomically increases both totalSeats and availableSeats while preserving booked seats', async () => {
      const eventId = randomUUID();
      eventRepository.seedEvent({
        id: eventId,
        eventCode: 'EVT-ADD',
        name: 'Capacity Boost Event',
        description: 'Event needing additional seats.',
        venue: 'Hyderabad',
        category: 'WORKSHOP',
        eventDateTime: new Date(futureIsoDate(10)),
        ticketPrice: '250.00',
        totalSeats: 100,
        availableSeats: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const updated = await eventService.addSeats(eventId, 50);
      expect(updated.totalSeats).toBe(150);
      expect(updated.availableSeats).toBe(70);
    });
  });
});
