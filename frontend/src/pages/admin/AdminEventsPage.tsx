import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, Plus, PlusCircle, Search, Trash2 } from 'lucide-react';
import { AddSeatsModal } from '../../components/admin/AddSeatsModal';
import { AdminShell } from '../../components/admin/AdminShell';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { Select } from '../../components/ui/Select';
import { useDeleteEventMutation, useEventsQuery } from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import {
  EVENT_CATEGORIES,
  EventCategory,
  EventItem,
  EventSortField,
  SortOrder,
} from '../../types/event';
import { formatCategoryLabel, formatCurrency, formatDateTime } from '../../utils/format';

const categoryOptions = EVENT_CATEGORIES.map((category) => ({
  value: category,
  label: formatCategoryLabel(category),
}));

const sortOptions = [
  { value: 'eventDateTime:asc', label: 'Event Date (Soonest)' },
  { value: 'eventDateTime:desc', label: 'Event Date (Latest)' },
  { value: 'ticketPrice:asc', label: 'Price (Low to High)' },
  { value: 'ticketPrice:desc', label: 'Price (High to Low)' },
  { value: 'name:asc', label: 'Name (A–Z)' },
];

export function AdminEventsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<EventCategory | ''>('');
  const [sortBy, setSortBy] = useState<EventSortField>('eventDateTime');
  const [order, setOrder] = useState<SortOrder>('asc');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useEventsQuery({
    name: searchTerm,
    category,
    includePast: true,
    page,
    limit: 10,
    sortBy,
    order,
  });

  const deleteMutation = useDeleteEventMutation();
  const { showToast } = useToast();
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      showToast({
        variant: 'success',
        title: 'Event deleted',
        description: `"${deleteTarget.name}" has been deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not delete event',
        description: getApiErrorMessage(err, 'Unable to delete event.'),
      });
      setDeleteTarget(null);
    }
  };

  return (
    <AdminShell>
      <div className="animate-fade-up space-y-6">
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              Catalog Controls
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Manage Events
            </h1>
            <p className="mt-1 text-sm text-[#766A70]">
              Create, edit, add capacity, or remove unbooked events across your entire catalog.
            </p>
          </div>
          <Link to="/admin/events/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Event
            </Button>
          </Link>
        </section>

        <Card className="p-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <Input
              label="Filter by event name"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              rightAdornment={<Search className="h-4 w-4 text-[#766A70]" aria-hidden="true" />}
            />
            <Select
              label="Category"
              placeholder="All categories"
              options={categoryOptions}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as EventCategory | '');
                setPage(1);
              }}
            />
            <Select
              label="Sort order"
              options={sortOptions}
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [nextField, nextOrder] = e.target.value.split(':') as [
                  EventSortField,
                  SortOrder,
                ];
                setSortBy(nextField);
                setOrder(nextOrder);
                setPage(1);
              }}
            />
          </div>
        </Card>

        {isLoading ? (
          <LoadingState message="Loading event catalog..." />
        ) : isError ? (
          <ErrorState
            message={getApiErrorMessage(error, 'Failed to fetch events.')}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No events found"
            description="No events match your current search or category filter."
            action={
              <Link to="/admin/events/new">
                <Button variant="primary">Create Event</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#EAE2E5] text-left text-sm">
                  <thead className="bg-[#FCFAFB] text-xs font-bold tracking-wider text-[#766A70] uppercase">
                    <tr>
                      <th className="px-4 py-3.5">Event</th>
                      <th className="px-4 py-3.5">Date &amp; Venue</th>
                      <th className="px-4 py-3.5">Price</th>
                      <th className="px-4 py-3.5">Availability</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2E5] bg-white">
                    {data.items.map((event) => (
                      <tr key={event.id} className="transition-colors hover:bg-[#F8EDF1]/40">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#241A1E]">{event.name}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-mono text-xs text-[#766A70]">
                              {event.eventCode}
                            </span>
                            <Badge variant="primary">{formatCategoryLabel(event.category)}</Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#241A1E]">
                          <p className="font-medium">{formatDateTime(event.eventDateTime)}</p>
                          <p className="text-xs text-[#766A70]">{event.venue}</p>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#241A1E]">
                          {formatCurrency(event.ticketPrice)}
                        </td>
                        <td className="px-4 py-3.5 text-[#241A1E]">
                          <span className="font-bold text-[#701C35]">{event.availableSeats}</span>{' '}
                          <span className="text-[#766A70]">/ {event.totalSeats}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <Link to={`/events/${event.id}`} aria-label={`View ${event.name}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSeatsEvent(event);
                              }}
                            >
                              <PlusCircle className="h-4 w-4" aria-hidden="true" />
                              Add Seats
                            </Button>
                            <Link
                              to={`/admin/events/${event.id}/edit`}
                              aria-label={`Edit ${event.name}`}
                            >
                              <Button variant="outline" size="sm">
                                <Edit3 className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${event.name}`}
                              className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                              onClick={() => {
                                setDeleteTarget(event);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Pagination pagination={data.pagination} onPageChange={setPage} />
          </div>
        )}

        <AddSeatsModal
          event={seatsEvent}
          onClose={() => {
            setSeatsEvent(null);
          }}
        />

        <ConfirmationDialog
          isOpen={deleteTarget !== null}
          title="Delete event?"
          description={
            deleteTarget
              ? `Delete "${deleteTarget.name}" (${deleteTarget.eventCode})? Events with booking history are protected and cannot be deleted.`
              : ''
          }
          confirmLabel="Delete Event"
          cancelLabel="Cancel"
          isLoading={deleteMutation.isPending}
          onCancel={() => {
            setDeleteTarget(null);
          }}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      </div>
    </AdminShell>
  );
}
