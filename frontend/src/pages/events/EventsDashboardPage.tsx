import { useState } from 'react';
import { Sparkles } from 'lucide-react';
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
import { EventSearchFilters } from '../../types/event';

const INITIAL_FILTERS: EventSearchFilters = {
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

function EventsLoadingGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="space-y-4 p-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex items-center justify-between pt-4">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-9 w-28" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export function EventsDashboardPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const { data, isLoading, isError, error, refetch } = useEventsQuery(filters);

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Upcoming Experiences
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {user ? `Welcome back, ${user.name}` : 'Discover & Book Upcoming Events'}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Browse verified conferences, workshops, concerts, and community gatherings with live
              seat availability.
            </p>
          </div>
        </div>
      </section>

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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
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
