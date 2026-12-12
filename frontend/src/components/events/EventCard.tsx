import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { EventItem } from '../../types/event';
import { formatCurrency, formatDateTime, isEventStarted } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EventCoverImage } from './EventCoverImage';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = started || soldOut;

  return (
    <Card className="group flex flex-col overflow-hidden hover:-translate-y-0.5 hover:border-[#922D4D]/45 hover:shadow-[0_14px_30px_-14px_rgba(112,28,53,0.22)]">
      <Link
        to={`/events/${event.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden focus-visible:outline-none"
        aria-label={`View details for ${event.name}`}
      >
        <EventCoverImage category={event.category} name={event.name} className="h-full w-full" />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            {started ? (
              <Badge variant="neutral">Started</Badge>
            ) : soldOut ? (
              <Badge variant="danger">Sold Out</Badge>
            ) : event.availableSeats <= 10 ? (
              <Badge variant="warning">Only {event.availableSeats} left</Badge>
            ) : (
              <Badge variant="success">Available</Badge>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#766A70]">
              <Users className="h-3.5 w-3.5 text-[#701C35]" aria-hidden="true" />
              {event.availableSeats} / {event.totalSeats} seats
            </span>
          </div>

          <Link to={`/events/${event.id}`} className="mt-3 block">
            <h2 className="font-display line-clamp-2 text-lg leading-snug font-bold text-[#241A1E] transition-colors group-hover:text-[#701C35]">
              {event.name}
            </h2>
          </Link>

          <div className="mt-3.5 space-y-2 text-sm text-[#766A70]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#701C35]" aria-hidden="true" />
              <span className="truncate text-[#241A1E]/90">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#701C35]" aria-hidden="true" />
              <span>{formatDateTime(event.eventDateTime)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#EAE2E5] pt-4">
          <div>
            <span className="block text-[11px] font-medium tracking-wide text-[#766A70] uppercase">
              From
            </span>
            <span className="font-display text-lg font-extrabold text-[#241A1E]">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          {bookingDisabled ? (
            <Button variant="outline" size="sm" disabled>
              {started ? 'Event Started' : 'Sold Out'}
            </Button>
          ) : (
            <Link to={`/events/${event.id}`}>
              <Button variant="primary" size="sm">
                View Details
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
