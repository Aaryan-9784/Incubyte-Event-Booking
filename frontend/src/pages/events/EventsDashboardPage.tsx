import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { EventCard } from '../../components/events/EventCard';
import { EventFilters } from '../../components/events/EventFilters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Pagination } from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Skeleton';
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
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <div className="flex items-center justify-between pt-3">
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
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<EventSearchFilters>(() => ({
    ...BASE_FILTERS,
    name: searchParams.get('name') ?? '',
    category: parseValidCategory(searchParams.get('category')),
    availableOnly: searchParams.get('availableOnly') === 'true',
  }));

  const { data, isLoading, isError, error, refetch } = useEventsQuery(filters);

  const resetFilters = () => {
    setFilters(BASE_FILTERS);
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      {/* Compact Editorial Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#EAE2E5] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Live Event Catalog
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            Explore Events
          </h1>
          <p className="mt-1 text-sm text-[#766A70]">
            Search upcoming concerts, conferences, workshops, and reserve seats with live
            availability.
          </p>
        </div>

        {data && (
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1.5 text-xs font-bold text-[#701C35] sm:self-auto">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{data.pagination.totalItems} upcoming event(s)</span>
          </div>
        )}
      </div>

      <EventFilters filters={filters} onChange={setFilters} onReset={resetFilters} />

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
