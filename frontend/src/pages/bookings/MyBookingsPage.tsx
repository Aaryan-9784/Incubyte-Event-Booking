import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { EventCoverImage } from '../../components/events/EventCoverImage';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Pagination } from '../../components/ui/Pagination';
import { useCancelBookingMutation, useMyBookingsQuery } from '../../hooks/useBookings';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { BookingItem } from '../../types/booking';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  isEventStarted,
} from '../../utils/format';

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

  const items = data?.items ?? [];
  const confirmedCount = items.filter((b) => b.status === 'CONFIRMED').length;
  const cancelledCount = items.filter((b) => b.status === 'CANCELLED').length;

  return (
    <div className="animate-fade-up space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Ticket Wallet
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#766A70]">
            Review your confirmed tickets and cancel eligible bookings before an event starts.
          </p>
        </div>

        {data && data.pagination.totalItems > 0 && (
          <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#922D4D]/25 bg-[#F8EDF1] px-3 py-2 text-[#701C35]">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              {data.pagination.totalItems} Total
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {confirmedCount} Confirmed (page)
            </span>
            {cancelledCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3 py-2 text-[#766A70]">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {cancelledCount} Cancelled (page)
              </span>
            )}
          </div>
        )}
      </section>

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
              <Card
                key={booking.id}
                className="overflow-hidden p-5 hover:border-[#922D4D]/35 hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <Link
                      to={`/events/${booking.event.id}`}
                      className="h-24 w-full shrink-0 overflow-hidden rounded-xl sm:w-36"
                    >
                      <EventCoverImage
                        category={booking.event.category}
                        name={booking.event.name}
                        compact
                        className="h-full w-full"
                      />
                    </Link>

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'neutral'}>
                          {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                        </Badge>
                        <Badge variant="primary">
                          {formatCategoryLabel(booking.event.category)}
                        </Badge>
                        <span className="font-mono text-xs text-[#766A70]">
                          Ref: {booking.bookingId}
                        </span>
                      </div>

                      <Link
                        to={`/events/${booking.event.id}`}
                        className="font-display block text-lg font-bold text-[#241A1E] transition-colors hover:text-[#701C35]"
                      >
                        {booking.event.name}
                      </Link>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#766A70]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                          {formatDateTime(booking.event.eventDateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Ticket className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                          {booking.tickets} ticket(s) @{' '}
                          {formatCurrency(booking.ticketPriceAtBooking)}
                        </span>
                      </div>

                      <p className="text-xs text-[#766A70]">
                        Booked on {formatDateTime(booking.bookedAt)}
                        {booking.paymentProvider === 'RAZORPAY' && booking.razorpayPaymentId && (
                          <span className="ml-2 inline-flex items-center rounded-md bg-[#F8EDF1] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#701C35]">
                            Razorpay: {booking.razorpayPaymentId}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-[#EAE2E5] pt-4 md:flex-col md:items-end md:border-t-0 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="block text-xs font-medium text-[#766A70]">Total Paid</span>
                      <span className="font-display text-xl font-extrabold text-[#241A1E]">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>

                    {canCancel ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                        onClick={() => {
                          setBookingToCancel(booking);
                        }}
                      >
                        Cancel Booking
                      </Button>
                    ) : booking.status === 'CONFIRMED' && eventStarted ? (
                      <span className="text-xs font-medium text-[#766A70]">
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
