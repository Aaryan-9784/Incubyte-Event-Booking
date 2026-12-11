import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CreditCard, ShieldCheck, TicketCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useEventsQuery } from '../hooks/useEvents';
import { EVENT_CATEGORIES } from '../types/event';

const commitments = [
  {
    icon: <TicketCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Fair Seat Guarantees',
    description:
      'Every reservation locks inventory atomically inside PostgreSQL so two buyers never get sold the same final seat.',
  },
  {
    icon: <CreditCard className="h-5 w-5" aria-hidden="true" />,
    title: 'Razorpay Protected Payments',
    description:
      'Ticket totals are calculated strictly on the server and processed in INR with cryptographic signature verification.',
  },
  {
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Flexible Self-Service',
    description:
      'Review confirmed booking history anytime and cancel eligible tickets before start time to release seats automatically.',
  },
];

export function AboutPage() {
  const { isAuthenticated } = useAuth();
  const { data } = useEventsQuery({ page: 1, limit: 1, sortBy: 'eventDateTime', order: 'asc' });

  return (
    <div className="animate-fade-up space-y-12 pb-8">
      {/* Clean Story Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#F8EDF1] opacity-90 blur-2xl"
        />
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <span className="inline-flex items-center rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1 text-xs font-bold tracking-wide text-[#701C35]">
              About INCUBYTE Event Booking
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#241A1E] sm:text-4xl">
              Every Ticket Protected. Every Seat Accounted For.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#766A70]">
              We built INCUBYTE Event Booking to make discovering live events, checking real-time
              availability, and completing Razorpay ticket checkout fast, transparent, and
              dependable.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/events">
                <Button variant="primary" size="lg">
                  Explore Events
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/register">
                  <Button variant="outline" size="lg">
                    Get Started
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-4">
            <div className="rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-5 text-center">
              <p className="font-display text-3xl font-extrabold text-[#701C35]">
                {data ? data.pagination.totalItems : 'Live'}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#766A70]">Upcoming Events</p>
            </div>
            <div className="rounded-2xl border border-[#EAE2E5] bg-[#FCFAFB] p-5 text-center">
              <p className="font-display text-3xl font-extrabold text-[#701C35]">
                {EVENT_CATEGORIES.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#766A70]">Event Categories</p>
            </div>
            <div className="col-span-2 rounded-2xl border border-[#922D4D]/20 bg-[#F8EDF1] p-4 text-center">
              <p className="text-xs font-bold text-[#701C35]">
                100% Server-Verified Totals &amp; Atomic Seat Locking
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Commitments */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Our Commitments
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
            Built Around Fairness &amp; Reliability
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {commitments.map((item) => (
            <Card key={item.title} className="p-6 hover:border-[#922D4D]/40 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                {item.icon}
              </span>
              <h3 className="font-display mt-4 text-lg font-bold text-[#241A1E]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#766A70]">{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Dark Maroon Callout */}
      <section className="flex flex-col justify-between gap-6 rounded-3xl bg-linear-to-r from-[#4A1024] via-[#701C35] to-[#4A1024] p-8 text-white shadow-xl sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#F8EDF1]/85 uppercase">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Ready When You Are
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Find your next conference, workshop, or live show.
          </h2>
        </div>
        <Link to="/events" className="shrink-0">
          <span className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#701C35] shadow-md transition-colors hover:bg-[#F8EDF1]">
            Browse Live Catalog
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </section>
    </div>
  );
}
