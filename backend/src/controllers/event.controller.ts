import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  AddSeatsBodyDto,
  CreateEventBodyDto,
  ListEventsQueryDto,
  SearchEventsQueryDto,
  UpdateEventBodyDto,
} from '../validators/event.validator';

export class EventController {
  private readonly eventService: EventService;

  constructor(eventService: EventService) {
    this.eventService = eventService;
  }

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateEventBodyDto;
    const event = await this.eventService.createEvent(body);
    sendSuccess(res, 201, event, 'Event created successfully');
  });

  listUpcoming = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ListEventsQueryDto;
    const result = await this.eventService.listUpcomingEvents(query);
    sendSuccess(res, 200, result);
  });

  search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as SearchEventsQueryDto;
    const result = await this.eventService.searchEvents({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      order: query.order,
      ...(query.name !== undefined ? { name: query.name } : {}),
      ...(query.venue !== undefined ? { venue: query.venue } : {}),
      ...(query.category !== undefined ? { category: query.category } : {}),
      ...(query.fromDate !== undefined ? { fromDate: new Date(query.fromDate) } : {}),
      ...(query.toDate !== undefined ? { toDate: new Date(query.toDate) } : {}),
      ...(query.minPrice !== undefined ? { minPrice: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { maxPrice: query.maxPrice } : {}),
      ...(query.availableOnly !== undefined ? { availableOnly: query.availableOnly } : {}),
      ...(query.includePast !== undefined ? { includePast: query.includePast } : {}),
    });
    sendSuccess(res, 200, result);
  });

  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.getEventById(req.params.id);
    sendSuccess(res, 200, event);
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateEventBodyDto;
    const event = await this.eventService.updateEvent(req.params.id, body);
    sendSuccess(res, 200, event, 'Event updated successfully');
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(req.params.id);
    sendSuccess(res, 200, { deleted: true }, 'Event deleted successfully');
  });

  addSeats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as AddSeatsBodyDto;
    const event = await this.eventService.addSeats(req.params.id, body.seats);
    sendSuccess(res, 200, event, 'Seats added successfully');
  });

  adminStats = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const stats = await this.eventService.getAdminStats();
    sendSuccess(res, 200, stats);
  });
}
