import { ApiSuccessResponse, PaginatedResult } from '../../types/api';
import { BookingItem } from '../../types/booking';
import { apiClient } from '../api/apiClient';

export const bookingService = {
  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    const response = await apiClient.post<ApiSuccessResponse<BookingItem>>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return response.data.data;
  },

  async getMyBookings(page = 1, limit = 10): Promise<PaginatedResult<BookingItem>> {
    const response = await apiClient.get<ApiSuccessResponse<PaginatedResult<BookingItem>>>(
      '/bookings/me',
      { params: { page, limit } },
    );
    return response.data.data;
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const response = await apiClient.post<ApiSuccessResponse<BookingItem>>(
      `/bookings/${bookingId}/cancel`,
    );
    return response.data.data;
  },
};
