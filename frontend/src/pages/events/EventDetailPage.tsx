import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, Ticket, Users } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { useBookTicketsMutation } from '../../hooks/useBookings';
import { useEventDetailQuery } from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { BookingItem } from '../../types/booking';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  isEventStarted,
} from '../../utils/format';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { data: event, isLoading, isError, error, refetch } = useEventDetailQuery(id);
  const bookMutation = useBookTicketsMutation();

  const [tickets, setTickets] = useState<number>(1);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  if (isLoading) {
    return <LoadingState message="Loading event details..." />;
  }

  if (isError || !event) {
    return (
      <ErrorState
        title="Event unavailable"
        message={getApiErrorMessage(error, 'Could not find the requested event.')}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.availableSeats <= 0;
  const maxSelectable = Math.max(1, event.availableSeats);
  const safeQuantity = Math.min(Math.max(1, tickets), maxSelectable);
  const estimatedTotal = (Number(event.ticketPrice) * safeQuantity).toFixed(2);

  const handleBookTickets = async () => {
    setBookingError(null);
    if (!isAuthenticated) {
      void navigate('/login', { state: { from: `/events/${event.id}` } });
      return;
    }

    try {
      const booking = await bookMutation.mutateAsync({
        eventId: event.id,
        tickets: safeQuantity,
      });
      setConfirmedBooking(booking);
      setTickets(1);
      showToast({
        variant: 'success',
        title: 'Booking confirmed!',
        description: `${String(booking.tickets)} ticket(s) reserved for ${event.name}.`,
      });
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to complete booking.');
      setBookingError(message);
      await refetch();
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to upcoming events
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 sm:p-8 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="primary">{formatCategoryLabel(event.category)}</Badge>
            <span className="text-xs font-medium text-slate-400">{event.eventCode}</span>
            {started ? (
              <Badge variant="neutral">Started</Badge>
            ) : soldOut ? (
              <Badge variant="danger">Sold Out</Badge>
            ) : (
              <Badge variant="success">{event.availableSeats} seats left</Badge>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {event.name}
          </h1>

          <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Venue</p>
                <p className="text-sm font-semibold text-slate-900">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Date &amp; Time</p>
                <p className="text-sm font-semibold text-slate-900">
                  {formatDateTime(event.eventDateTime)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Capacity</p>
                <p className="text-sm font-semibold text-slate-900">
                  {event.availableSeats} / {event.totalSeats} available
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-base font-semibold text-slate-900">About this event</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {event.description}
            </p>
          </div>
        </Card>

        <Card className="h-fit p-6">
          <h2 className="text-lg font-semibold text-slate-900">Reserve Tickets</h2>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(event.ticketPrice)}
            <span className="text-sm font-normal text-slate-500"> / ticket</span>
          </p>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Booking Confirmed
              </div>
              <p className="mt-1 text-xs">
                Reference: <span className="font-mono">{confirmedBooking.bookingId}</span>
              </p>
              <p className="mt-1 text-xs">
                Total charged: <strong>{formatCurrency(confirmedBooking.totalPrice)}</strong> (
                {confirmedBooking.tickets} ticket(s))
              </p>
              <Link
                to="/my-bookings"
                className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline"
              >
                View in My Bookings →
              </Link>
            </div>
          )}

          {bookingError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {bookingError}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ticket-quantity"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Number of tickets
              </label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={started || soldOut || safeQuantity <= 1}
                  aria-label="Decrease ticket quantity"
                  onClick={() => {
                    setTickets((prev) => Math.max(1, prev - 1));
                  }}
                >
                  −
                </Button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  disabled={started || soldOut}
                  value={safeQuantity}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setTickets(1);
                    } else {
                      setTickets(Math.min(Math.max(1, parsed), maxSelectable));
                    }
                  }}
                  className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-sm font-semibold text-slate-900"
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={started || soldOut || safeQuantity >= maxSelectable}
                  aria-label="Increase ticket quantity"
                  onClick={() => {
                    setTickets((prev) => Math.min(maxSelectable, prev + 1));
                  }}
                >
                  +
                </Button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Maximum selectable right now: {event.availableSeats}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">
                  {safeQuantity} × {formatCurrency(event.ticketPrice)}
                </span>
                <span className="font-bold text-slate-900">{formatCurrency(estimatedTotal)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Final total is securely calculated on the server.
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={started || soldOut}
              isLoading={bookMutation.isPending}
              onClick={() => {
                void handleBookTickets();
              }}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              {started
                ? 'Event Already Started'
                : soldOut
                  ? 'Sold Out'
                  : isAuthenticated
                    ? 'Confirm Booking'
                    : 'Sign in to Book'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
