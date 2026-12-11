import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  BarChart3,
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
import { AdminShell } from '../../components/admin/AdminShell';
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

interface StatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
}

function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <Card className="p-5 hover:border-[#922D4D]/40 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[#766A70] uppercase">
          {label}
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
          {icon}
        </span>
      </div>
      <p className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#241A1E]">
        {value}
      </p>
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

  const reservedSeats = stats ? Math.max(0, stats.totalSeats - stats.availableSeats) : 0;
  const occupancyPct =
    stats && stats.totalSeats > 0 ? Math.round((reservedSeats / stats.totalSeats) * 100) : 0;

  return (
    <AdminShell>
      <div className="animate-fade-up space-y-7">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              Operations Overview
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#766A70]">
              Monitor live capacity, confirmed bookings, and manage upcoming platform events.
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
        </section>

        {/* Live API Statistics Cards */}
        {statsLoading ? (
          <LoadingState message="Loading overview metrics..." />
        ) : statsError ? (
          <ErrorState
            title="Metrics unavailable"
            message={getApiErrorMessage(statsErrObj, 'Unable to load admin metrics.')}
          />
        ) : stats ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard
                label="Total Events"
                value={stats.totalEvents}
                icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
              />
              <StatCard
                label="Upcoming Events"
                value={stats.upcomingEvents}
                icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
              />
              <StatCard
                label="Total Seats"
                value={stats.totalSeats}
                icon={<Armchair className="h-5 w-5" aria-hidden="true" />}
              />
              <StatCard
                label="Available Seats"
                value={stats.availableSeats}
                icon={<Armchair className="h-5 w-5" aria-hidden="true" />}
              />
              <StatCard
                label="Confirmed Bookings"
                value={stats.confirmedBookings}
                icon={<TicketCheck className="h-5 w-5" aria-hidden="true" />}
              />
            </div>

            {/* Genuine Inventory Occupancy Analytics Bar */}
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#241A1E]">Live Inventory Occupancy</h2>
                    <p className="text-xs text-[#766A70]">
                      Calculated strictly from live database seat totals across all events
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="font-display text-lg font-extrabold text-[#701C35]">
                    {occupancyPct}% reserved
                  </span>
                  <p className="text-xs text-[#766A70]">
                    {reservedSeats} booked &middot; {stats.availableSeats} remaining
                  </p>
                </div>
              </div>
              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#F8EDF1]">
                <div
                  className="h-full rounded-full bg-linear-to-r from-[#701C35] to-[#922D4D] transition-all duration-500"
                  style={{ width: `${String(occupancyPct)}%` }}
                />
              </div>
            </Card>
          </div>
        ) : null}

        {/* Upcoming Events Recent Activity Table */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#241A1E]">Upcoming Events</h2>
              <p className="text-xs text-[#766A70]">
                Quick-manage capacity, edits, or unbooked deletions
              </p>
            </div>
            <Link
              to="/admin/events"
              className="text-sm font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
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
                <table className="min-w-full divide-y divide-[#EAE2E5] text-left text-sm">
                  <thead className="bg-[#FCFAFB] text-xs font-bold tracking-wider text-[#766A70] uppercase">
                    <tr>
                      <th className="px-4 py-3.5">Event</th>
                      <th className="px-4 py-3.5">Date &amp; Venue</th>
                      <th className="px-4 py-3.5">Price</th>
                      <th className="px-4 py-3.5">Seats</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2E5] bg-white">
                    {eventsData.items.map((event) => (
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
    </AdminShell>
  );
}
