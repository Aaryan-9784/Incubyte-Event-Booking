import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Compass,
  Database,
  Lock,
  ShieldCheck,
  TicketCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/brand/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';

const workflowSteps = [
  {
    step: '01',
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
    title: 'Discover & Filter Events',
    description:
      'Search upcoming conferences, concerts, workshops, and community gatherings by title, venue, category, date window, or ticket price.',
  },
  {
    step: '02',
    icon: <TicketCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Reserve With Atomic Seat Locking',
    description:
      'Every booking executes inside a PostgreSQL transaction with conditional row updates so simultaneous requests can never oversell seats.',
  },
  {
    step: '03',
    icon: <CalendarCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Manage & Cancel Safely',
    description:
      'View confirmed bookings with price snapshots in My Bookings and release tickets back into the live seat pool before an event starts.',
  },
];

const architecturePillars = [
  {
    icon: <Database className="h-5 w-5" aria-hidden="true" />,
    title: 'PostgreSQL Transactional Consistency',
    description:
      'Ticket price calculations, available seat decrements, and seat restoration on cancellation run server-side inside ACID transactions.',
  },
  {
    icon: <Lock className="h-5 w-5" aria-hidden="true" />,
    title: 'HttpOnly Cookies & CSRF Protection',
    description:
      'Authentication uses signed JWTs stored in HttpOnly cookies, paired with double-submit X-CSRF-Token checks on state-changing requests.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Role-Based Access Control (RBAC)',
    description:
      'Strict separation between public attendees and ADMIN catalog operators protects event creation, seat expansion, and deletion guards.',
  },
];

export function AboutPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="animate-fade-up space-y-12 pb-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#F8EDF1] opacity-80 blur-2xl"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1 text-xs font-bold tracking-wide text-[#701C35]">
              About The Platform
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#241A1E] sm:text-4xl">
              Built for Reliable Event Discovery &amp; Fair Ticketing
            </h1>
            <p className="text-base leading-relaxed text-[#766A70]">
              INCUBYTE Event Booking connects attendees with curated live experiences while
              protecting every reservation with database-level seat guarantees and clean
              engineering.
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

          <div className="shrink-0 rounded-2xl bg-linear-to-br from-[#701C35] to-[#35101D] p-7 text-white shadow-lg">
            <BrandLogo variant="horizontal" theme="white" size="md" />
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#F8EDF1]/85">
              Engineered with Test-Driven Development, clean layered APIs, and strict TypeScript
              validation across frontend and backend.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Attendee Experience
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
            How Booking Works
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {workflowSteps.map((item) => (
            <Card key={item.step} className="p-6 hover:border-[#922D4D]/40 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                  {item.icon}
                </span>
                <span className="font-display text-2xl font-extrabold text-[#EAE2E5]">
                  {item.step}
                </span>
              </div>
              <h3 className="font-display mt-5 text-lg font-bold text-[#241A1E]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#766A70]">{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Engineering & Security Guarantees */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Platform Trust
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
            Security &amp; Data Integrity
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {architecturePillars.map((pillar) => (
            <Card key={pillar.title} className="bg-[#FCFAFB] p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                {pillar.icon}
              </span>
              <h3 className="mt-4 text-base font-bold text-[#241A1E]">{pillar.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#766A70]">{pillar.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
