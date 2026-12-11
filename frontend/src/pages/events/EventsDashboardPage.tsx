import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Sparkles } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { EventCard } from '../../components/events/EventCard';
import { EventFilters } from '../../components/events/EventFilters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Pagination } from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { useEventsQuery } from '../../hooks/useEvents';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { EVENT_CATEGORIES, EventCategory, EventSearchFilters } from '../../types/event';

const BASE_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
  availableOnly: false,
  page: 1,
  limit: 9,
  sortBy: 'eventDateTime',
  order: 'asc',
};

function parseValidCategory(raw: string | null): EventCategory | '' {
  if (!raw) return '';
  return (EVENT_CATEGORIES as readonly string[]).includes(raw) ? (raw as EventCategory) : '';
}

function EventsLoadingGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="overflow-hidden">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-4 p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center justify-between pt-4">
              <Skeleton className="h-7 w-20" />
              <Skeleton className="h-9 w-28" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function EventsDashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<EventSearchFilters>(() => ({
    ...BASE_FILTERS,
    name: searchParams.get('name') ?? '',
    category: parseValidCategory(searchParams.get('category')),
    availableOnly: searchParams.get('availableOnly') === 'true',
  }));

  const { data, isLoading, isError, error, refetch } = useEventsQuery(filters);

  const handleFiltersChange = (next: EventSearchFilters) => {
    setFilters(next);
  };

  const resetFilters = () => {
    setFilters(BASE_FILTERS);
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#F8EDF1] blur-2xl"
        />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3 py-1 text-xs font-bold text-[#701C35]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Upcoming Experiences
            </div>
            <h1 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              {user ? `Explore Events — Welcome, ${user.name}` : 'Explore Events'}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#766A70]">
              Browse verified conferences, concerts, workshops, and community gatherings with live
              database-backed seat availability.
            </p>
          </div>
          {data && (
            <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3.5 py-2 text-xs font-semibold text-[#701C35] sm:self-auto">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{data.pagination.totalItems} upcoming event(s)</span>
            </div>
          )}
        </div>
      </section>

      <EventFilters filters={filters} onChange={handleFiltersChange} onReset={resetFilters} />

      {isLoading ? (
        <EventsLoadingGrid />
      ) : isError ? (
        <ErrorState
          title="Could not load events"
          message={getApiErrorMessage(error, 'Failed to fetch upcoming events.')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No matching upcoming events"
          description="Try broadening your search keywords, date range, or price filters."
          action={
            <Button variant="outline" onClick={resetFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          <Pagination
            pagination={data.pagination}
            onPageChange={(nextPage) => {
              setFilters((prev) => ({ ...prev, page: nextPage }));
            }}
          />
        </>
      )}
    </div>
  );
}
