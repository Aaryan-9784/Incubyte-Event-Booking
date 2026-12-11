import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  TicketCheck,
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

const platformBenefits = [
  {
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
    title: 'Easy Event Discovery',
    description:
      'Find upcoming conferences, concerts, workshops, and seminars with instant search and category filters.',
  },
  {
    icon: <Ticket className="h-5 w-5" aria-hidden="true" />,
    title: 'Simple Ticket Booking',
    description:
      'Select your ticket quantity, review clear server-verified pricing, and reserve your spot in moments.',
  },
  {
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Real-Time Seat Availability',
    description:
      'Transactional seat locking updates remaining capacity immediately and prevents double bookings.',
  },
  {
    icon: <TicketCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Convenient Booking Management',
    description:
      'Track confirmed tickets anytime in My Bookings and cancel eligible bookings before events begin.',
  },
];

const howItWorksSteps = [
  {
    step: '01',
    icon: <Search className="h-5 w-5" aria-hidden="true" />,
    title: 'Discover an Event',
    description:
      'Browse upcoming live events or filter by category, venue, date, and ticket price.',
  },
  {
    step: '02',
    icon: <Ticket className="h-5 w-5" aria-hidden="true" />,
    title: 'Choose Your Tickets',
    description: 'Inspect event details, check live remaining capacity, and select your seats.',
  },
  {
    step: '03',
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Confirm Your Booking',
    description: 'Complete secure reservation and access your booking reference in My Bookings.',
  },
];

export function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [discoverCategory, setDiscoverCategory] = useState<EventCategory | ''>('');

  const {
    data: featuredData,
    isLoading: featuredLoading,
    isError: featuredError,
    error: featuredErrObj,
    refetch: refetchFeatured,
  } = useEventsQuery({
    page: 1,
    limit: 3,
    sortBy: 'eventDateTime',
    order: 'asc',
  });

  const {
    data: exploreData,
    isLoading: exploreLoading,
    isError: exploreError,
    error: exploreErrObj,
    refetch: refetchExplore,
  } = useEventsQuery({
    name: discoverQuery,
    category: discoverCategory,
    page: 1,
    limit: 3,
    sortBy: 'eventDateTime',
    order: 'asc',
  });

  const featuredEvents = featuredData?.items ?? [];
  const spotlightEvent = featuredEvents.length > 0 ? featuredEvents[0] : undefined;
  const secondaryEvent = featuredEvents.length > 1 ? featuredEvents[1] : undefined;
  const exploreEvents = exploreData?.items ?? [];

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    void navigate(trimmed ? `/events?name=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* 1. HERO SECTION */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-[0_14px_40px_-20px_rgba(112,28,53,0.18)] sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F8EDF1] opacity-90 blur-2xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#701C35]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Incubyte Event Discovery &amp; Ticketing
            </div>

            <h1 className="font-display text-3xl leading-[1.12] font-extrabold tracking-tight text-[#241A1E] sm:text-5xl">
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

          {/* Editorial Multi-Card Event Visual Collage */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 gap-3.5 rounded-2xl bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-5 text-white shadow-xl sm:grid-cols-12">
              <div className="flex items-center justify-between gap-2 sm:col-span-12">
                <BrandLogo variant="horizontal" theme="white" size="sm" />
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#F8EDF1] uppercase">
                  Live Events
                </span>
              </div>

              <div className="sm:col-span-12">
                {spotlightEvent ? (
                  <div className="overflow-hidden rounded-xl border border-white/20 bg-white/10 backdrop-blur-xs">
                    <div className="aspect-video w-full overflow-hidden">
                      <EventCoverImage
                        category={spotlightEvent.category}
                        name={spotlightEvent.name}
                        eventCode={spotlightEvent.eventCode}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#F8EDF1]/80 uppercase">
                          Featured Upcoming
                        </p>
                        <h2 className="font-display mt-0.5 truncate text-base font-bold text-white">
                          {spotlightEvent.name}
                        </h2>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-[#F8EDF1]/85">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatDateTime(spotlightEvent.eventDateTime)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {spotlightEvent.venue}
                          </span>
                        </p>
                      </div>
                      <Link to={`/events/${spotlightEvent.id}`} className="shrink-0">
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#701C35] transition-colors hover:bg-[#F8EDF1]">
                          View Event
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/20">
                    <EventCoverImage
                      category="CONFERENCE"
                      name="Incubyte Featured Experiences"
                      className="aspect-video w-full"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:col-span-12">
                <div className="overflow-hidden rounded-xl border border-white/15 bg-white/10 p-3">
                  <div className="aspect-[16/9] overflow-hidden rounded-lg">
                    <EventCoverImage
                      category={secondaryEvent ? secondaryEvent.category : 'CONCERT'}
                      name={secondaryEvent ? secondaryEvent.name : 'Concerts & Music'}
                      compact
                      className="h-full w-full"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-bold text-white">
                    {secondaryEvent ? secondaryEvent.name : 'Live Concerts & Stage'}
                  </p>
                  <p className="text-[11px] text-[#F8EDF1]/80">
                    {secondaryEvent
                      ? formatCurrency(secondaryEvent.ticketPrice)
                      : 'Verified seat capacity'}
                  </p>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/15 bg-white/10 p-3">
                  <div className="aspect-[16/9] overflow-hidden rounded-lg">
                    <EventCoverImage
                      category="WORKSHOP"
                      name="Workshops & Seminars"
                      compact
                      className="h-full w-full"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-bold text-white">
                    Workshops &amp; Tech Labs
                  </p>
                  <p className="text-[11px] text-[#F8EDF1]/80">Real-time ticket locking</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED EVENTS SECTION */}
      <section id="featured-events" className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              Upcoming Highlights
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Featured Events
            </h2>
            <p className="mt-1 text-sm text-[#766A70]">
              Explore real upcoming events fetched live with verified ticket prices and
              availability.
            </p>
          </div>
          <Link to="/events">
            <Button variant="outline" size="sm">
              View All Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        {featuredLoading ? (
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
        ) : featuredError ? (
          <ErrorState
            title="Could not load featured events"
            message={getApiErrorMessage(featuredErrObj, 'Failed to fetch upcoming events.')}
            onRetry={() => {
              void refetchFeatured();
            }}
          />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events available"
            description="Check back soon or browse the catalog as administrators publish new events."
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

      {/* 3. INTERACTIVE EXPLORE EVENTS SECTION */}
      <section
        id="explore-events"
        className="space-y-6 rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              Interactive Preview
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
              Explore Events by Category
            </h2>
            <p className="mt-1 text-sm text-[#766A70]">
              Filter upcoming events live or open the full catalog for date, venue, and price
              controls.
            </p>
          </div>
          <Link to="/events">
            <Button variant="primary" size="md">
              Explore All Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        <div className="flex flex-col gap-4 border-y border-[#EAE2E5] py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <label htmlFor="landing-discover-search" className="sr-only">
              Filter featured events by name
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#766A70]"
              aria-hidden="true"
            />
            <input
              id="landing-discover-search"
              type="text"
              value={discoverQuery}
              onChange={(e) => {
                setDiscoverQuery(e.target.value);
              }}
              placeholder="Quick filter by event name..."
              className="w-full rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] py-2 pr-3 pl-10 text-sm text-[#241A1E] placeholder-[#766A70]/75 focus:border-[#701C35] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#701C35]/15"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => {
                setDiscoverCategory('');
              }}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                discoverCategory === ''
                  ? 'border-[#701C35] bg-[#701C35] text-white'
                  : 'border-[#EAE2E5] bg-[#FCFAFB] text-[#766A70] hover:border-[#922D4D]/40 hover:bg-[#F8EDF1] hover:text-[#701C35]'
              }`}
            >
              All Categories
            </button>
            {EVENT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setDiscoverCategory(category);
                }}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  discoverCategory === category
                    ? 'border-[#701C35] bg-[#701C35] text-white'
                    : 'border-[#EAE2E5] bg-[#FCFAFB] text-[#766A70] hover:border-[#922D4D]/40 hover:bg-[#F8EDF1] hover:text-[#701C35]'
                }`}
              >
                {formatCategoryLabel(category)}
              </button>
            ))}
          </div>
        </div>

        {exploreLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="overflow-hidden">
                <Skeleton className="aspect-video w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : exploreError ? (
          <ErrorState
            title="Could not load filtered events"
            message={getApiErrorMessage(exploreErrObj, 'Failed to filter events.')}
            onRetry={() => {
              void refetchExplore();
            }}
          />
        ) : exploreEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events match this filter"
            description="Reset the quick filter or browse the complete upcoming catalog."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setDiscoverQuery('');
                  setDiscoverCategory('');
                }}
              >
                Reset Filter
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {exploreEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* 4. WHY CHOOSE INCUBYTE? */}
      <section id="why-incubyte" className="space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Engineered For Trust
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            Why Choose Incubyte?
          </h2>
          <p className="mt-1.5 text-sm text-[#766A70]">
            Built around real-time inventory accuracy, clear discovery, and effortless booking
            management.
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

      {/* 5. HOW IT WORKS */}
      <section className="rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Simple Three-Step Flow
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-3xl">
            How It Works
          </h2>
          <p className="mt-1.5 text-sm text-[#766A70]">
            Go from event discovery to confirmed tickets in minutes.
          </p>
        </div>

        <div className="relative mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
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

      {/* 6. CALL-TO-ACTION BANNER */}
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
