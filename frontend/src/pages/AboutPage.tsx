import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Layers,
  Lock,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/brand/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';

const bookingSafeguards = [
  {
    title: 'Zero Ticket Overselling',
    detail:
      'Every booking validates and decrements availableSeats atomically inside a PostgreSQL transaction so concurrent requests cannot oversell capacity.',
  },
  {
    title: 'Locked Ticket Pricing Snapshots',
    detail:
      'Totals are calculated strictly on the backend with exact Decimal arithmetic and stored at booking time regardless of later event price updates.',
  },
  {
    title: 'Instant Seat Restoration',
    detail:
      'Cancelling an eligible booking before the event starts atomically updates status to CANCELLED and restores those exact seats once.',
  },
  {
    title: 'Protected Event History',
    detail:
      'Administrators can expand seat capacity anytime and edit details safely while events with confirmed bookings remain protected against deletion.',
  },
];

const architecturePillars = [
  {
    icon: <Database className="h-5 w-5" aria-hidden="true" />,
    title: 'PostgreSQL ACID Transactions',
    description:
      'Conditional row-level seat updates guarantee consistency across simultaneous bookings and cancellations.',
  },
  {
    icon: <Lock className="h-5 w-5" aria-hidden="true" />,
    title: 'HttpOnly Cookies & CSRF Guards',
    description:
      'Signed JWTs in HttpOnly cookies paired with X-CSRF-Token validation protect every authenticated session.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Role-Based Access Control',
    description:
      'Clear separation between public browsing, USER bookings, and ADMIN catalog governance.',
  },
  {
    icon: <MailCheck className="h-5 w-5" aria-hidden="true" />,
    title: 'Single-Use Password Recovery',
    description:
      'Forgot-password recovery issues 5-minute SHA-256 hashed tokens delivered cleanly via HTTPS mail webhook & SMTP.',
  },
];

export function AboutPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="animate-fade-up space-y-12 pb-8">
      {/* Editorial Mission Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2E5] bg-white p-6 shadow-2xs sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#F8EDF1] opacity-85 blur-2xl"
        />
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center rounded-full border border-[#922D4D]/25 bg-[#F8EDF1] px-3.5 py-1 text-xs font-bold tracking-wide text-[#701C35]">
              About Us &amp; Craftsmanship
            </span>
            <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-[#241A1E] sm:text-4xl">
              Built for Reliable Event Discovery &amp; Fair Ticketing
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#766A70]">
              INCUBYTE Event Booking pairs an intuitive, clutter-free booking interface with strict
              server-side transactional reliability—ensuring every attendee seat is accurate, every
              price snapshot is immutable, and every operation is thoroughly tested.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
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

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-7 text-white shadow-xl">
              <BrandLogo variant="horizontal" theme="white" size="md" />
              <div className="mt-5 space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#F8EDF1]/90">
                <p className="flex items-center gap-2 font-semibold text-white">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Clean Layered Full-Stack Architecture
                </p>
                <p className="leading-relaxed text-[#F8EDF1]/80">
                  React + TypeScript + Tailwind CSS UI backed by Express.js, Prisma ORM, and
                  PostgreSQL with Red-Green-Refactor TDD verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Booking Safeguards */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Reliability By Design
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
            How We Protect Every Ticket Reservation
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {bookingSafeguards.map((item) => (
            <Card key={item.title} className="p-6 hover:border-[#922D4D]/40 hover:shadow-md">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#241A1E]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#766A70]">{item.detail}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Security & Engineering Architecture */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Platform Trust
          </p>
          <h2 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
            Security &amp; Engineering Foundation
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {architecturePillars.map((pillar) => (
            <Card key={pillar.title} className="bg-[#FCFAFB] p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                {pillar.icon}
              </span>
              <h3 className="font-display mt-4 text-base font-bold text-[#241A1E]">
                {pillar.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#766A70]">{pillar.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
