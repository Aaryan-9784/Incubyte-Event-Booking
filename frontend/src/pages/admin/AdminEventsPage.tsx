import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { AddSeatsModal } from '../../components/admin/AddSeatsModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { useDeleteEventMutation, useEventsQuery } from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { EventItem } from '../../types/event';
import { formatCategoryLabel, formatCurrency, formatDateTime } from '../../utils/format';

export function AdminEventsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useEventsQuery({
    name: searchTerm,
    includePast: true,
    page,
    limit: 10,
    sortBy: 'eventDateTime',
    order: 'asc',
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, add capacity, or remove unbooked events.
          </p>
        </div>
        <Link to="/admin/events/new">
          <Button variant="primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Event
          </Button>
        </Link>
      </div>

      <Card className="p-4">
        <div className="max-w-sm">
          <Input
            label="Filter by event name"
            placeholder="Search events..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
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
          description="No upcoming events match your filter."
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
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Date &amp; Venue</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Availability</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {data.items.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-500">
                            {event.eventCode}
                          </span>
                          <Badge variant="primary">{formatCategoryLabel(event.category)}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <p>{formatDateTime(event.eventDateTime)}</p>
                        <p className="text-xs text-slate-500">{event.venue}</p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {event.availableSeats} / {event.totalSeats}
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
                            className="text-red-600 hover:bg-red-50"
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
  );
}
