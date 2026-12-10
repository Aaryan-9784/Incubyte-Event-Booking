import { ApiSuccessResponse, PaginatedResult } from '../../types/api';
import {
  CreateEventPayload,
  EventItem,
  EventSearchFilters,
  EventStats,
  UpdateEventPayload,
} from '../../types/event';
import { apiClient } from '../api/apiClient';

function buildSearchParams(filters: EventSearchFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.name?.trim()) params.name = filters.name.trim();
  if (filters.venue?.trim()) params.venue = filters.venue.trim();
  if (filters.category) params.category = filters.category;
  if (filters.fromDate) params.fromDate = new Date(filters.fromDate).toISOString();
  if (filters.toDate) params.toDate = new Date(filters.toDate).toISOString();
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    params.minPrice = filters.minPrice;
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    params.maxPrice = filters.maxPrice;
  }
  if (filters.availableOnly) params.availableOnly = 'true';
  if (filters.page !== undefined) params.page = String(filters.page);
  if (filters.limit !== undefined) params.limit = String(filters.limit);
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.order) params.order = filters.order;
  return params;
}

export const eventService = {
  async listUpcoming(
    page = 1,
    limit = 9,
    sortBy = 'eventDateTime',
    order = 'asc',
  ): Promise<PaginatedResult<EventItem>> {
    const response = await apiClient.get<ApiSuccessResponse<PaginatedResult<EventItem>>>(
      '/events',
      {
        params: { page, limit, sortBy, order },
      },
    );
    return response.data.data;
  },

  async search(filters: EventSearchFilters): Promise<PaginatedResult<EventItem>> {
    const response = await apiClient.get<ApiSuccessResponse<PaginatedResult<EventItem>>>(
      '/events/search',
      {
        params: buildSearchParams(filters),
      },
    );
    return response.data.data;
  },

  async getById(id: string): Promise<EventItem> {
    const response = await apiClient.get<ApiSuccessResponse<EventItem>>(`/events/${id}`);
    return response.data.data;
  },

  async create(payload: CreateEventPayload): Promise<EventItem> {
    const response = await apiClient.post<ApiSuccessResponse<EventItem>>('/events', payload);
    return response.data.data;
  },

  async update(id: string, payload: UpdateEventPayload): Promise<EventItem> {
    const response = await apiClient.put<ApiSuccessResponse<EventItem>>(`/events/${id}`, payload);
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const response = await apiClient.post<ApiSuccessResponse<EventItem>>(
      `/events/${id}/add-seats`,
      { seats },
    );
    return response.data.data;
  },

  async getAdminStats(): Promise<EventStats> {
    const response = await apiClient.get<ApiSuccessResponse<EventStats>>('/events/admin/stats');
    return response.data.data;
  },
};
