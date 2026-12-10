import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  Calendar,
  CalendarCheck,
  Edit3,
  Eye,
  Plus,
  PlusCircle,
  TicketCheck,
  Trash2,
} from 'lucide-react';
import { AddSeatsModal } from '../../components/admin/AddSeatsModal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { useAdminStatsQuery, useDeleteEventMutation, useEventsQuery } from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { EventItem } from '../../types/event';
import { formatCategoryLabel, formatCurrency, formatDateTime } from '../../utils/format';

interface MetricCardProps {
  label: string;
  value: number;
  icon: ReactNode;
}

function MetricCard({ label, value, icon }: MetricCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
    </Card>
  );
}

export function AdminDashboardPage() {
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrObj,
  } = useAdminStatsQuery();
  const {
    data: eventsData,
    isLoading: eventsLoading,
    isError: eventsError,
    error: eventsErrObj,
    refetch,
  } = useEventsQuery({ page: 1, limit: 10, sortBy: 'eventDateTime', order: 'asc' });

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
        description: `"${deleteTarget.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      showToast({
        variant: 'error',
        title: 'Delete blocked',
        description: getApiErrorMessage(error, 'Unable to delete event.'),
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor ticket capacity, confirmed bookings, and manage upcoming events.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/events">
            <Button variant="outline">Manage All Events</Button>
          </Link>
          <Link to="/admin/events/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Event
            </Button>
          </Link>
        </div>
      </div>

      {statsLoading ? (
        <LoadingState message="Loading overview metrics..." />
      ) : statsError ? (
        <ErrorState
          title="Metrics unavailable"
          message={getApiErrorMessage(statsErrObj, 'Unable to load admin metrics.')}
        />
      ) : stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard
            label="Total Events"
            value={stats.totalEvents}
            icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
          />
          <MetricCard
            label="Upcoming Events"
            value={stats.upcomingEvents}
            icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
          />
          <MetricCard
            label="Total Seats"
            value={stats.totalSeats}
            icon={<Armchair className="h-5 w-5" aria-hidden="true" />}
          />
          <MetricCard
            label="Available Seats"
            value={stats.availableSeats}
            icon={<Armchair className="h-5 w-5" aria-hidden="true" />}
          />
          <MetricCard
            label="Confirmed Bookings"
            value={stats.confirmedBookings}
            icon={<TicketCheck className="h-5 w-5" aria-hidden="true" />}
          />
        </div>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Upcoming Events</h2>
          <Link
            to="/admin/events"
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            View full catalog →
          </Link>
        </div>

        {eventsLoading ? (
          <LoadingState message="Loading upcoming events..." />
        ) : eventsError ? (
          <ErrorState
            message={getApiErrorMessage(eventsErrObj, 'Failed to load events.')}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : !eventsData || eventsData.items.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            description="Create your first event to start accepting ticket bookings."
            action={
              <Link to="/admin/events/new">
                <Button variant="primary">Create Event</Button>
              </Link>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Date &amp; Venue</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {eventsData.items.map((event) => (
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
                        <span className="font-semibold">{event.availableSeats}</span> /{' '}
                        {event.totalSeats}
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
                            Seats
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
        )}
      </section>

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
            ? `Are you sure you want to delete "${deleteTarget.name}"? Events with existing bookings cannot be deleted.`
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
