import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Pagination } from '../../components/ui/Pagination';
import { useCancelBookingMutation, useMyBookingsQuery } from '../../hooks/useBookings';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { BookingItem } from '../../types/booking';
import { formatCurrency, formatDateTime, isEventStarted } from '../../utils/format';

export function MyBookingsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useMyBookingsQuery(page, 10);
  const cancelMutation = useCancelBookingMutation();
  const { showToast } = useToast();
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    try {
      await cancelMutation.mutateAsync(bookingToCancel.id);
      showToast({
        variant: 'success',
        title: 'Booking cancelled',
        description: `${String(bookingToCancel.tickets)} seat(s) were restored to ${bookingToCancel.event.name}.`,
      });
      setBookingToCancel(null);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Cancellation failed',
        description: getApiErrorMessage(err, 'Unable to cancel booking.'),
      });
      setBookingToCancel(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your confirmed tickets and cancel eligible bookings before an event starts.
        </p>
      </div>

      {isLoading ? (
        <LoadingState message="Loading your bookings..." />
      ) : isError ? (
        <ErrorState
          title="Could not load bookings"
          message={getApiErrorMessage(error, 'Failed to fetch booking history.')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't reserved tickets for any events yet. Explore upcoming events to get started."
          action={
            <Link to="/events">
              <Button variant="primary">Explore Upcoming Events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {data.items.map((booking) => {
            const eventStarted = isEventStarted(booking.event.eventDateTime);
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <Card key={booking.id} className="p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'neutral'}>
                        {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                      </Badge>
                      <span className="font-mono text-xs text-slate-500">
                        Ref: {booking.bookingId}
                      </span>
                    </div>

                    <Link
                      to={`/events/${booking.event.id}`}
                      className="block text-lg font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {booking.event.name}
                    </Link>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {formatDateTime(booking.event.eventDateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Ticket className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {booking.tickets} ticket(s) @ {formatCurrency(booking.ticketPriceAtBooking)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Booked on {formatDateTime(booking.bookedAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-slate-500">Total Paid</span>
                      <span className="text-xl font-bold text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>

                    {canCancel ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-red-200 text-red-700 hover:bg-red-50"
                        onClick={() => {
                          setBookingToCancel(booking);
                        }}
                      >
                        Cancel Booking
                      </Button>
                    ) : booking.status === 'CONFIRMED' && eventStarted ? (
                      <span className="text-xs font-medium text-slate-500">
                        Cancellation closed (event started)
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </div>
      )}

      <ConfirmationDialog
        isOpen={bookingToCancel !== null}
        title="Cancel this booking?"
        description={
          bookingToCancel
            ? `Are you sure you want to cancel ${String(bookingToCancel.tickets)} ticket(s) for "${bookingToCancel.event.name}"? Those seats will be released back to the public pool.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        isLoading={cancelMutation.isPending}
        onCancel={() => {
          setBookingToCancel(null);
        }}
        onConfirm={() => {
          void handleConfirmCancel();
        }}
      />
    </div>
  );
}
