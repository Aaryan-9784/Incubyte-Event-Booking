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

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventStats {
  totalEvents: number;
  upcomingEvents: number;
  totalSeats: number;
  availableSeats: number;
  confirmedBookings: number;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  ticketPrice: string;
  totalSeats: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  fromDate?: string;
  toDate?: string;
  minPrice?: string;
  maxPrice?: string;
  availableOnly?: boolean;
  includePast?: boolean;
  page?: number;
  limit?: number;
  sortBy?: EventSortField;
  order?: SortOrder;
}
