import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingService } from '../services/bookings/bookingService';
import { eventKeys } from './useEvents';

export const bookingKeys = {
  all: ['bookings'] as const,
  mine: (page: number, limit: number) => [...bookingKeys.all, 'me', page, limit] as const,
};

export function useMyBookingsQuery(page = 1, limit = 10) {
  return useQuery({
    queryKey: bookingKeys.mine(page, limit),
    queryFn: () => bookingService.getMyBookings(page, limit),
  });
}

export function useBookTicketsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, tickets }: { eventId: string; tickets: number }) =>
      bookingService.bookTickets(eventId, tickets),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      ]);
    },
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => bookingService.cancelBooking(bookingId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
      ]);
    },
  });
}
