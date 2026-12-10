export const EVENT_CATEGORIES = [
  'CONFERENCE',
  'CONCERT',
  'WORKSHOP',
  'SEMINAR',
  'SPORTS',
  'THEATER',
  'NETWORKING',
  'OTHER',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type EventSortField = 'eventDateTime' | 'ticketPrice' | 'name' | 'createdAt';
export type SortOrder = 'asc' | 'desc';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDateTime: Date;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  ticketPrice: string | number;
  totalSeats: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: EventCategory;
  eventDateTime?: string;
  ticketPrice?: string | number;
  totalSeats?: number;
}

export interface ListEventsParams {
  page: number;
  limit: number;
  sortBy: EventSortField;
  order: SortOrder;
  now?: Date;
}

export interface SearchEventsParams extends ListEventsParams {
  name?: string;
  venue?: string;
  category?: EventCategory;
  fromDate?: Date;
  toDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  availableOnly?: boolean;
  includePast?: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface EventStats {
  totalEvents: number;
  upcomingEvents: number;
  totalSeats: number;
  availableSeats: number;
  confirmedBookings: number;
}

export interface ListBookingsParams {
  page: number;
  limit: number;
}
