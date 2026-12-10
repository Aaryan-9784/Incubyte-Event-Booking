import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eventService } from '../services/events/eventService';
import { CreateEventPayload, EventSearchFilters, UpdateEventPayload } from '../types/event';

export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (filters: EventSearchFilters) => [...eventKeys.lists(), filters] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
  adminStats: () => [...eventKeys.all, 'adminStats'] as const,
};

function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.name?.trim() ||
    filters.venue?.trim() ||
    filters.category ||
    filters.fromDate ||
    filters.toDate ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.availableOnly ||
    filters.includePast,
  );
}

export function useEventsQuery(filters: EventSearchFilters) {
  return useQuery({
    queryKey: eventKeys.list(filters),
    queryFn: () =>
      hasActiveFilters(filters)
        ? eventService.search(filters)
        : eventService.listUpcoming(
            filters.page ?? 1,
            filters.limit ?? 9,
            filters.sortBy ?? 'eventDateTime',
            filters.order ?? 'asc',
          ),
  });
}

export function useEventDetailQuery(id: string | undefined) {
  return useQuery({
    queryKey: eventKeys.detail(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('Event ID is required');
      return eventService.getById(id);
    },
    enabled: Boolean(id),
  });
}

export function useAdminStatsQuery(enabled = true) {
  return useQuery({
    queryKey: eventKeys.adminStats(),
    queryFn: () => eventService.getAdminStats(),
    enabled,
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEventPayload) => eventService.create(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useUpdateEventMutation(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateEventPayload) => eventService.update(eventId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => eventService.delete(eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useAddSeatsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, seats }: { eventId: string; seats: number }) =>
      eventService.addSeats(eventId, seats),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
