import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import { EventItem } from '../../types/event';
import {
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  isEventStarted,
} from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = started || soldOut;

  return (
    <Card className="flex flex-col justify-between p-5 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge variant="primary">{formatCategoryLabel(event.category)}</Badge>
          {started ? (
            <Badge variant="neutral">Started</Badge>
          ) : soldOut ? (
            <Badge variant="danger">Sold Out</Badge>
          ) : event.availableSeats <= 10 ? (
            <Badge variant="warning">{event.availableSeats} left</Badge>
          ) : (
            <Badge variant="success">Available</Badge>
          )}
        </div>

        <h2 className="mt-3 line-clamp-2 text-lg font-semibold text-slate-900">{event.name}</h2>
        <p className="mt-1 text-xs font-medium tracking-wide text-slate-400">{event.eventCode}</p>

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{formatDateTime(event.eventDateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              {event.availableSeats} of {event.totalSeats} seats available
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket price</span>
          <span className="text-lg font-bold text-slate-900">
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
              Book Tickets
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}
