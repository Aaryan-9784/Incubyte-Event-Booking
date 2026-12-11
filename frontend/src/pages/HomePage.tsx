import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  Compass,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  TicketCheck,
} from 'lucide-react';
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

const platformBenefits = [
  {
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
    title: 'Easy Event Discovery',
    description:
      'Find conferences, concerts, workshops, and seminars by venue, category, date, or budget.',
  },
  {
    icon: <CreditCard className="h-5 w-5" aria-hidden="true" />,
    title: 'Razorpay Secured Checkout',
    description:
      'Pay safely in INR with verified Razorpay orders and backend-calculated ticket totals.',
  },
  {
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Real-Time Seat Availability',
    description:
      'Atomic seat locking updates live inventory instantly and eliminates double bookings.',
  },
  {
    icon: <TicketCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Effortless Booking Control',
    description:
      'Access e-ticket references anytime in My Bookings and cancel eligible seats before start.',
  },
];

const howItWorksSteps = [
  {
    step: '01',
    icon: <Search className="h-5 w-5" aria-hidden="true" />,
    title: 'Discover an Event',
    description: 'Browse upcoming live events or filter by category, venue, date, and price.',
  },
  {
    step: '02',
    icon: <Ticket className="h-5 w-5" aria-hidden="true" />,
    title: 'Choose Your Tickets',
    description: 'Check live remaining seats and select the exact quantity for your group.',
  },
  {
    step: '03',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Pay & Confirm Instantly',
    description: 'Complete checkout cleanly and manage every reservation inside My Bookings.',
  },
];

export function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | ''>('');

  const spotlightQuery = useEventsQuery({
    page: 1,
    limit: 3,
    sortBy: 'eventDateTime',
    order: 'asc',
  });

  const featuredQuery = useEventsQuery({
    ...(selectedCategory ? { category: selectedCategory } : {}),
    page: 1,
    limit: 3,
    sortBy: 'eventDateTime',
    order: 'asc',
  });

  const spotlightEvents = spotlightQuery.data?.items ?? [];
  const spotlightEvent = spotlightEvents.length > 0 ? spotlightEvents[0] : undefined;
  const featuredEvents = featuredQuery.data?.items ?? [];
  const { isLoading, isError, error, refetch } = featuredQuery;

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    void navigate(trimmed ? `/events?name=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div className="space-y-14 pb-8">
      {/* 1. CLEAN EDITORIAL HERO */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-[0_14px_40px_-22px_rgba(112,28,53,0.18)] sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F8EDF1] opacity-90 blur-2xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#701C35]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Curated Live Events &amp; Verified Ticketing
            </div>

            <h1 className="font-display text-3xl leading-[1.1] font-extrabold tracking-tight text-[#241A1E] sm:text-5xl">
              Discover Experiences.
              <span className="block text-[#701C35]">Create Memories.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#766A70] sm:text-lg">
              Explore exciting events, discover new experiences, and book your next unforgettable
              moment with Incubyte.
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
                    {isAdmin ? 'Admin Dashboard' : 'View My Bookings'}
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

          {/* Single Clean Spotlight Showcase */}
          <div className="lg:col-span-5">
            {spotlightEvent ? (
              <div className="overflow-hidden rounded-2xl border border-[#4A1024]/25 bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-5 text-white shadow-xl">
                <div className="overflow-hidden rounded-xl border border-white/15">
                  <div className="aspect-video w-full overflow-hidden">
                    <EventCoverImage
                      category={spotlightEvent.category}
                      name={spotlightEvent.name}
                      eventCode={spotlightEvent.eventCode}
                      className="h-full w-full"
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#F8EDF1]/80">
                    <span className="font-bold tracking-[0.14em] uppercase">Next Spotlight</span>
                    <span>
                      {spotlightEvent.availableSeats} of {spotlightEvent.totalSeats} seats open
                    </span>
                  </div>
                  <h2 className="font-display line-clamp-1 text-xl font-bold text-white">
                    {spotlightEvent.name}
                  </h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#F8EDF1]/85">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateTime(spotlightEvent.eventDateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {spotlightEvent.venue}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
                  <div>
                    <span className="block text-[11px] text-[#F8EDF1]/75">Starts at</span>
                    <span className="font-display text-xl font-extrabold text-white">
                      {formatCurrency(spotlightEvent.ticketPrice)}
                    </span>
                  </div>
                  <Link to={`/events/${spotlightEvent.id}`}>
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#701C35] transition-colors hover:bg-[#F8EDF1]">
                      View Event
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[#4A1024]/25 bg-linear-to-br from-[#701C35] to-[#35101D] p-5 text-white shadow-xl">
                <div className="aspect-video overflow-hidden rounded-xl border border-white/15">
                  <EventCoverImage
                    category="CONFERENCE"
                    name="Incubyte Featured Experiences"
                    className="h-full w-full"
                  />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#F8EDF1]/90">
                  Discover upcoming conferences, workshops, concerts, and community gatherings with
                  instant Razorpay checkout and live seat protection.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. UNIFIED FEATURED EVENTS WITH CLEAN CATEGORY PILLS */}
      <section id="featured-events" className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              Upcoming Lineup
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Featured Events
            </h2>
            <p className="mt-1 text-sm text-[#766A70]">
              Live upcoming events with real-time seat inventory and verified pricing.
            </p>
          </div>
          <Link to="/events">
            <Button variant="outline" size="sm">
              View All Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
            }}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === ''
                ? 'border-[#701C35] bg-[#701C35] text-white'
                : 'border-[#EAE2E5] bg-white text-[#766A70] hover:border-[#922D4D]/40 hover:bg-[#F8EDF1] hover:text-[#701C35]'
            }`}
          >
            All Categories
          </button>
          {EVENT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category);
              }}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === category
                  ? 'border-[#701C35] bg-[#701C35] text-white'
                  : 'border-[#EAE2E5] bg-white text-[#766A70] hover:border-[#922D4D]/40 hover:bg-[#F8EDF1] hover:text-[#701C35]'
              }`}
            >
              {formatCategoryLabel(category)}
            </button>
          ))}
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
            message={getApiErrorMessage(error, 'Failed to fetch upcoming events.')}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events match this category"
            description="Select another category or view the complete event catalog."
            action={
              selectedCategory ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedCategory('');
                  }}
                >
                  Show All Categories
                </Button>
              ) : (
                <Link to="/events">
                  <Button variant="primary">Explore Events</Button>
                </Link>
              )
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

      {/* 3. WHY CHOOSE INCUBYTE? */}
      <section id="why-incubyte" className="space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Built For Trust
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            Why Choose Incubyte?
          </h2>
          <p className="mt-1.5 text-sm text-[#766A70]">
            Real-time capacity protection, verified Razorpay checkout, and effortless management.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {platformBenefits.map((item) => (
            <Card
              key={item.title}
              className="p-6 hover:-translate-y-0.5 hover:border-[#922D4D]/40 hover:shadow-md"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                {item.icon}
              </span>
              <h3 className="font-display mt-4 text-base font-bold text-[#241A1E]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#766A70]">{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Simple Three-Step Flow
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            How It Works
          </h2>
          <p className="mt-1.5 text-sm text-[#766A70]">
            Go from event discovery to confirmed e-tickets in under a minute.
          </p>
        </div>

        <div className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-9 right-[16%] left-[16%] hidden h-0.5 bg-[#EAE2E5] md:block"
          />
          {howItWorksSteps.map((step) => (
            <div
              key={step.step}
              className="relative flex flex-col items-center rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-6 text-center transition-colors hover:border-[#922D4D]/35 hover:bg-[#F8EDF1]/40"
            >
              <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#701C35] text-white shadow-sm">
                {step.icon}
              </div>
              <span className="mt-3 rounded-full bg-[#F8EDF1] px-2.5 py-0.5 text-[11px] font-bold text-[#701C35]">
                Step {step.step}
              </span>
              <h3 className="font-display mt-3 text-lg font-bold text-[#241A1E]">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#766A70]">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CALL-TO-ACTION BANNER */}
      <section className="overflow-hidden rounded-3xl bg-linear-to-r from-[#4A1024] via-[#701C35] to-[#4A1024] px-6 py-12 text-center text-white shadow-xl sm:px-12">
        <div className="mx-auto max-w-2xl space-y-5">
          <p className="text-xs font-bold tracking-[0.2em] text-[#F8EDF1]/85 uppercase">
            Start Exploring
          </p>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ready for Your Next Experience?
          </h2>
          <p className="text-sm leading-relaxed text-[#F8EDF1]/90 sm:text-base">
            Explore upcoming events and find something worth remembering.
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
                  Get Started
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
