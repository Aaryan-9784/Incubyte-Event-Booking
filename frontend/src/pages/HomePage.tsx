import { FormEvent, ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  CalendarCheck,
  Code2,
  Compass,
  Drama,
  MapPin,
  Mic2,
  Music,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  TicketCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/brand/BrandLogo';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { EventCard } from '../components/events/EventCard';
import { EventCoverImage } from '../components/events/EventCoverImage';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { useEventsQuery } from '../hooks/useEvents';
import { getApiErrorMessage } from '../services/api/apiClient';
import { EVENT_CATEGORIES, EventCategory } from '../types/event';
import { formatCategoryLabel, formatCurrency, formatDateTime } from '../utils/format';

const categoryMeta: Record<EventCategory, { icon: ReactNode; summary: string }> = {
  CONFERENCE: {
    icon: <Mic2 className="h-5 w-5" aria-hidden="true" />,
    summary: 'Keynotes & engineering summits',
  },
  CONCERT: {
    icon: <Music className="h-5 w-5" aria-hidden="true" />,
    summary: 'Live performances & music nights',
  },
  WORKSHOP: {
    icon: <Code2 className="h-5 w-5" aria-hidden="true" />,
    summary: 'Hands-on craft & skill labs',
  },
  SEMINAR: {
    icon: <Briefcase className="h-5 w-5" aria-hidden="true" />,
    summary: 'Executive sessions & panels',
  },
  SPORTS: {
    icon: <Trophy className="h-5 w-5" aria-hidden="true" />,
    summary: 'Tournaments & stadium fixtures',
  },
  THEATER: {
    icon: <Drama className="h-5 w-5" aria-hidden="true" />,
    summary: 'Stage productions & cultural arts',
  },
  NETWORKING: {
    icon: <Users className="h-5 w-5" aria-hidden="true" />,
    summary: 'Meetups & community circles',
  },
  OTHER: {
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
    summary: 'Curated special gatherings',
  },
};

const platformBenefits = [
  {
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
    title: 'Simple Event Discovery',
    description:
      'Filter upcoming events by title, venue, category, date window, or price range directly against the catalog.',
  },
  {
    icon: <TicketCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Convenient Ticket Booking',
    description:
      'Choose your ticket count, preview server-verified totals, and confirm bookings in one streamlined flow.',
  },
  {
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Real-Time Seat Availability',
    description:
      'Transactional database locking prevents overselling and keeps remaining seat counts accurate across concurrent bookings.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Secure Authentication',
    description:
      'Protected with JWT HttpOnly session cookies, CSRF validation, bcrypt hashing, and role-based access control.',
  },
  {
    icon: <Ticket className="h-5 w-5" aria-hidden="true" />,
    title: 'Easy Booking Management',
    description:
      'Review every confirmed booking receipt in My Bookings and release seats safely before events begin.',
  },
];

export function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');

  const { data, isLoading, isError, error, refetch } = useEventsQuery({
    page: 1,
    limit: 3,
    sortBy: 'eventDateTime',
    order: 'asc',
  });

  const featuredEvents = data?.items ?? [];
  const spotlightEvent = featuredEvents.length > 0 ? featuredEvents[0] : undefined;

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    void navigate(trimmed ? `/events?name=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* A. HERO SECTION */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-[0_14px_40px_-20px_rgba(112,28,53,0.18)] sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F8EDF1] opacity-80 blur-2xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#701C35]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Curated Live Experiences &amp; Instant Ticketing
            </div>

            <h1 className="font-display text-3xl leading-[1.12] font-extrabold tracking-tight text-[#241A1E] sm:text-5xl">
              Discover Experiences.
              <span className="block text-[#701C35]">Create Memories.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#766A70] sm:text-lg">
              Explore exciting events, discover new experiences, and book your next unforgettable
              moment with real-time seat availability.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col gap-2.5 rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-2 sm:flex-row sm:items-center"
            >
              <label htmlFor="hero-event-search" className="sr-only">
                Search upcoming events
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#766A70]"
                  aria-hidden="true"
                />
                <input
                  id="hero-event-search"
                  type="text"
                  value={heroSearch}
                  onChange={(e) => {
                    setHeroSearch(e.target.value);
                  }}
                  placeholder="Search conferences, concerts, workshops..."
                  className="w-full rounded-xl bg-transparent py-2.5 pr-3 pl-10 text-sm text-[#241A1E] placeholder-[#766A70]/75 focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="md" className="shrink-0">
                Search Events
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/events">
                <Button variant="primary" size="lg">
                  Explore Events
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              {isAuthenticated ? (
                <Link to={isAdmin ? '/admin' : '/my-bookings'}>
                  <Button variant="outline" size="lg">
                    {isAdmin ? 'Open Admin Dashboard' : 'View My Bookings'}
                  </Button>
                </Link>
              ) : (
                <Link to="/register">
                  <Button variant="outline" size="lg">
                    Get Started
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-[#4A1024]/30 bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-6 text-white shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <BrandLogo variant="horizontal" theme="white" size="sm" />
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#F8EDF1] uppercase">
                  Live Catalog
                </span>
              </div>

              {spotlightEvent ? (
                <div className="mt-6 space-y-4">
                  <div className="overflow-hidden rounded-xl border border-white/15">
                    <EventCoverImage
                      category={spotlightEvent.category}
                      name={spotlightEvent.name}
                      eventCode={spotlightEvent.eventCode}
                      className="aspect-video w-full"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.16em] text-[#F8EDF1]/75 uppercase">
                      Next Upcoming Highlight
                    </p>
                    <h2 className="font-display mt-1 line-clamp-1 text-lg font-bold text-white">
                      {spotlightEvent.name}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#F8EDF1]/85">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateTime(spotlightEvent.eventDateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {spotlightEvent.venue}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/15 pt-4">
                    <div>
                      <span className="block text-[11px] text-[#F8EDF1]/70">
                        {spotlightEvent.availableSeats} of {spotlightEvent.totalSeats} seats open
                      </span>
                      <span className="font-display text-lg font-extrabold text-white">
                        {formatCurrency(spotlightEvent.ticketPrice)}
                      </span>
                    </div>
                    <Link to={`/events/${spotlightEvent.id}`}>
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#701C35] transition-colors hover:bg-[#F8EDF1]">
                        View Details
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4 rounded-xl border border-white/15 bg-white/5 p-5">
                  <p className="text-xs font-bold tracking-[0.16em] text-[#F8EDF1]/80 uppercase">
                    Platform Highlights
                  </p>
                  <p className="text-sm leading-relaxed text-[#F8EDF1]/90">
                    Browse verified live events, inspect real-time seat inventory, and book tickets
                    in seconds with strict zero-oversell protection.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3">
                      <p className="font-bold text-white">Transactional Locking</p>
                      <p className="mt-0.5 text-[#F8EDF1]/75">No double-booked seats</p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3">
                      <p className="font-bold text-white">Instant Receipts</p>
                      <p className="mt-0.5 text-[#F8EDF1]/75">Manage or cancel anytime</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* B. FEATURED UPCOMING EVENTS */}
      <section id="featured-events" className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              On Sale Now
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Featured Upcoming Events
            </h2>
            <p className="mt-1 text-sm text-[#766A70]">
              Live events fetched directly from the platform catalog with verified seat
              availability.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#701C35] transition-colors hover:text-[#4A1024]"
          >
            View All Events
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="overflow-hidden">
                <Skeleton className="aspect-video w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load featured events"
            message={getApiErrorMessage(error, 'Failed to load upcoming events.')}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events published yet"
            description="Check back soon or browse all events to see newly scheduled experiences."
            action={
              <Link to="/events">
                <Button variant="primary">Explore Events</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* C. EXPLORE CATEGORIES */}
      <section id="categories" className="space-y-6">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Browse By Format
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            Explore Categories
          </h2>
          <p className="mt-1 text-sm text-[#766A70]">
            Select any supported event category to filter upcoming sessions immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EVENT_CATEGORIES.map((category) => {
            const info = categoryMeta[category];
            return (
              <Link
                key={category}
                to={`/events?category=${encodeURIComponent(category)}`}
                className="group block"
              >
                <Card className="flex h-full items-start gap-3.5 p-4 hover:-translate-y-0.5 hover:border-[#922D4D]/45 hover:bg-[#FCFAFB] hover:shadow-md">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35] transition-colors group-hover:bg-[#701C35] group-hover:text-white">
                    {info.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241A1E] group-hover:text-[#701C35]">
                      {formatCategoryLabel(category)}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#766A70]">{info.summary}</p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* D. WHY CHOOSE INCUBYTE */}
      <section
        id="why-incubyte"
        className="rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Engineered For Trust
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            Why Choose Incubyte Event Booking?
          </h2>
          <p className="mt-2 text-sm text-[#766A70]">
            Every screen and transaction is crafted for clarity, speed, and booking reliability.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {platformBenefits.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-5 transition-colors hover:border-[#922D4D]/35 hover:bg-[#F8EDF1]/40"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                {item.icon}
              </span>
              <h3 className="mt-4 text-base font-bold text-[#241A1E]">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#766A70]">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* E. DARK MAROON CALL TO ACTION */}
      <section className="overflow-hidden rounded-3xl bg-linear-to-r from-[#4A1024] via-[#701C35] to-[#4A1024] px-6 py-12 text-center text-white shadow-xl sm:px-12">
        <div className="mx-auto max-w-2xl space-y-5">
          <p className="text-xs font-bold tracking-[0.2em] text-[#F8EDF1]/85 uppercase">
            Ready To Attend
          </p>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Your Next Great Experience Starts Here.
          </h2>
          <p className="text-sm leading-relaxed text-[#F8EDF1]/85 sm:text-base">
            Browse upcoming events, check live remaining capacity, and reserve your seats in
            seconds.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/events">
              <span className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#701C35] shadow-md transition-colors hover:bg-[#F8EDF1]">
                Explore Events
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            {!isAuthenticated && (
              <Link to="/register">
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20">
                  Create Free Account
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
