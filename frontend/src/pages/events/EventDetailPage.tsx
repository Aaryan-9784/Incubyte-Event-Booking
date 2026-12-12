import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  MapPin,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { EventCoverImage } from '../../components/events/EventCoverImage';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import {
  useBookTicketsMutation,
  useCreateRazorpayOrderMutation,
  usePaymentConfigQuery,
  useVerifyRazorpayPaymentMutation,
} from '../../hooks/useBookings';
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
import { loadRazorpayCheckoutScript } from '../../utils/razorpay';
import { downloadBookingReceiptPdf } from '../../utils/receiptPdf';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const { data: event, isLoading, isError, error, refetch } = useEventDetailQuery(id);
  const { data: paymentConfig } = usePaymentConfigQuery();
  const bookMutation = useBookTicketsMutation();
  const createOrderMutation = useCreateRazorpayOrderMutation();
  const verifyPaymentMutation = useVerifyRazorpayPaymentMutation();

  const initialTickets = (location.state as { tickets?: number } | null)?.tickets;
  const [tickets, setTickets] = useState<number>(
    typeof initialTickets === 'number' && initialTickets >= 1 ? initialTickets : 1,
  );
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);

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
  const isPaidWithRazorpay = Boolean(paymentConfig?.enabled) && Number(estimatedTotal) >= 1;
  const isSubmittingBooking =
    bookMutation.isPending ||
    createOrderMutation.isPending ||
    verifyPaymentMutation.isPending ||
    isProcessingCheckout;

  const completeReservationSuccess = (booking: BookingItem) => {
    setConfirmedBooking(booking);
    setTickets(1);
    showToast({
      variant: 'success',
      title: 'Booking confirmed!',
      description: `${String(booking.tickets)} ticket(s) reserved for ${event.name}.`,
    });
  };

  const handleBookTickets = async () => {
    setBookingError(null);
    if (!isAuthenticated) {
      void navigate('/login', {
        state: { from: `/events/${event.id}`, tickets: safeQuantity },
      });
      return;
    }

    if (isPaidWithRazorpay) {
      setIsProcessingCheckout(true);
      try {
        const scriptReady = await loadRazorpayCheckoutScript();
        if (!scriptReady || typeof window.Razorpay !== 'function') {
          throw new Error(
            'Unable to load Razorpay Checkout right now. Please check your connection and try again.',
          );
        }

        const order = await createOrderMutation.mutateAsync({
          eventId: event.id,
          tickets: safeQuantity,
        });

        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'INCUBYTE Event Booking',
          description: `${event.name} (${String(order.tickets)} ticket${order.tickets > 1 ? 's' : ''})`,
          order_id: order.orderId,
          prefill: {
            name: user?.name ?? '',
            email: user?.email ?? '',
          },
          theme: { color: '#701C35' },
          modal: {
            ondismiss: () => {
              setIsProcessingCheckout(false);
            },
          },
          handler: (paymentResponse) => {
            void (async () => {
              try {
                const verifiedBooking = await verifyPaymentMutation.mutateAsync({
                  eventId: event.id,
                  payload: {
                    tickets: safeQuantity,
                    razorpayOrderId: paymentResponse.razorpay_order_id,
                    razorpayPaymentId: paymentResponse.razorpay_payment_id,
                    razorpaySignature: paymentResponse.razorpay_signature,
                  },
                });
                completeReservationSuccess(verifiedBooking);
              } catch (verifyErr) {
                setBookingError(
                  getApiErrorMessage(verifyErr, 'Payment verification failed. Contact support.'),
                );
                await refetch();
              } finally {
                setIsProcessingCheckout(false);
              }
            })();
          },
        });
        rzp.open();
      } catch (err) {
        const message = getApiErrorMessage(err, 'Could not initiate Razorpay checkout.');
        setBookingError(message);
        setIsProcessingCheckout(false);
        await refetch();
      }
      return;
    }

    try {
      const booking = await bookMutation.mutateAsync({
        eventId: event.id,
        tickets: safeQuantity,
      });
      completeReservationSuccess(booking);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to complete booking.');
      setBookingError(message);
      await refetch();
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#766A70] transition-colors hover:text-[#701C35]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to upcoming events
      </Link>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="aspect-[21/9] w-full overflow-hidden">
            <EventCoverImage
              category={event.category}
              name={event.name}
              eventCode={event.eventCode}
              className="h-full w-full"
            />
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="primary">{formatCategoryLabel(event.category)}</Badge>
              <span className="font-mono text-xs font-medium text-[#766A70]">
                {event.eventCode}
              </span>
              {started ? (
                <Badge variant="neutral">Started</Badge>
              ) : soldOut ? (
                <Badge variant="danger">Sold Out</Badge>
              ) : (
                <Badge variant="success">{event.availableSeats} seats left</Badge>
              )}
            </div>

            <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              {event.name}
            </h1>

            <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-4 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#766A70]">Venue</p>
                  <p className="text-sm font-bold text-[#241A1E]">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#766A70]">Date &amp; Time</p>
                  <p className="text-sm font-bold text-[#241A1E]">
                    {formatDateTime(event.eventDateTime)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#766A70]">Capacity</p>
                  <p className="text-sm font-bold text-[#241A1E]">
                    {event.availableSeats} / {event.totalSeats} available
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 border-t border-[#EAE2E5] pt-6">
              <h2 className="font-display text-base font-bold text-[#241A1E]">About this event</h2>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#766A70]">
                {event.description}
              </p>
            </div>
          </div>
        </Card>

        <Card className="h-fit border-[#EAE2E5] p-6 lg:sticky lg:top-24">
          <div className="border-b border-[#EAE2E5] pb-4">
            <span className="text-xs font-bold tracking-[0.14em] text-[#701C35] uppercase">
              Booking Summary
            </span>
            <h2 className="font-display mt-1 text-lg font-bold text-[#241A1E]">Reserve Tickets</h2>
            <p className="mt-2 font-display text-3xl font-extrabold text-[#241A1E]">
              {formatCurrency(event.ticketPrice)}
              <span className="text-sm font-normal text-[#766A70]"> / ticket</span>
            </p>
          </div>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-4 overflow-hidden rounded-2xl border border-[#EAE2E5] bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#EAE2E5] bg-[#F8EDF1] px-4 py-3">
                <div className="flex items-center gap-2 font-bold text-[#701C35]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span className="text-sm">Booking Confirmed</span>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-emerald-800 uppercase">
                  Confirmed
                </span>
              </div>

              <div className="space-y-2.5 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#766A70]">Receipt Ref</span>
                  <span className="font-mono font-semibold text-[#241A1E]">
                    #{confirmedBooking.bookingId.slice(0, 8).toUpperCase()}
                  </span>
                </div>
                {confirmedBooking.razorpayPaymentId && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#766A70]">Payment ID</span>
                    <span className="font-mono font-medium text-[#241A1E]">
                      {confirmedBooking.razorpayPaymentId}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#766A70]">Tickets</span>
                  <span className="font-semibold text-[#241A1E]">
                    {confirmedBooking.tickets}{' '}
                    {confirmedBooking.tickets === 1 ? 'Ticket' : 'Tickets'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#EAE2E5] pt-2.5">
                  <span className="font-semibold text-[#241A1E]">Total Paid</span>
                  <span className="font-display text-base font-extrabold text-[#701C35]">
                    {formatCurrency(confirmedBooking.totalPrice)}
                  </span>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      downloadBookingReceiptPdf(confirmedBooking, {
                        name: user?.name,
                        email: user?.email,
                      });
                    }}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Receipt (PDF)
                  </Button>
                  <Link
                    to="/my-bookings"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3 py-2 text-xs font-semibold text-[#241A1E] transition-colors hover:border-[#701C35]/30 hover:bg-[#F8EDF1] hover:text-[#701C35]"
                  >
                    View in My Bookings
                  </Link>
                </div>
              </div>
            </div>
          )}

          {bookingError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {bookingError}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ticket-quantity"
                className="mb-2 block text-sm font-semibold text-[#241A1E]"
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
                  className="w-20 rounded-xl border border-[#EAE2E5] bg-white px-3 py-2 text-center text-sm font-bold text-[#241A1E] focus:border-[#701C35] focus:outline-none focus:ring-2 focus:ring-[#701C35]/15"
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
              <p className="mt-1.5 text-xs text-[#766A70]">
                Maximum selectable right now: {event.availableSeats}
              </p>
            </div>

            <div className="rounded-2xl border border-[#922D4D]/20 bg-[#F8EDF1] p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#701C35]">
                  {safeQuantity} × {formatCurrency(event.ticketPrice)}
                </span>
                <span className="font-display text-lg font-extrabold text-[#35101D]">
                  {formatCurrency(estimatedTotal)}
                </span>
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#766A70]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#701C35]" aria-hidden="true" />
                {isPaidWithRazorpay
                  ? 'Secured by Razorpay Checkout (UPI, Cards, NetBanking). Total calculated server-side.'
                  : 'Final total is securely calculated on the server.'}
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={started || soldOut}
              isLoading={isSubmittingBooking}
              onClick={() => {
                void handleBookTickets();
              }}
            >
              {isPaidWithRazorpay ? (
                <CreditCard className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Ticket className="h-4 w-4" aria-hidden="true" />
              )}
              {started
                ? 'Event Already Started'
                : soldOut
                  ? 'Sold Out'
                  : !isAuthenticated
                    ? 'Sign in to Book'
                    : isPaidWithRazorpay
                      ? 'Pay with Razorpay'
                      : 'Confirm Booking'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
