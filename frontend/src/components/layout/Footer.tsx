import { Link } from 'react-router-dom';
import { ShieldCheck, TicketCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { BrandLogo } from '../brand/BrandLogo';

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="border-t border-[#4A1024] bg-[#35101D] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex">
              <BrandLogo variant="horizontal" theme="white" size="md" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F8EDF1]/80">
              A modern, reliable event-ticketing platform built with transactional seat integrity,
              real-time capacity updates, and seamless booking management.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-[#F8EDF1]/90">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1">
                <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Zero-Oversell Seat Locking
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified Access Control
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 md:col-span-7 md:justify-items-end">
            <div>
              <h3 className="text-xs font-bold tracking-[0.16em] text-[#F8EDF1]/70 uppercase">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F8EDF1]/90">
                <li>
                  <Link to="/" className="transition-colors hover:text-white hover:underline">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="transition-colors hover:text-white hover:underline">
                    Explore Events
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#why-incubyte"
                    className="transition-colors hover:text-white hover:underline"
                  >
                    Why Choose Incubyte
                  </Link>
                </li>
                {isAuthenticated && (
                  <li>
                    <Link
                      to="/my-bookings"
                      className="transition-colors hover:text-white hover:underline"
                    >
                      My Bookings
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-[0.16em] text-[#F8EDF1]/70 uppercase">
                Account &amp; Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F8EDF1]/90">
                {!isAuthenticated ? (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        Sign In
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        Get Started
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/my-bookings"
                        className="transition-colors hover:text-white hover:underline"
                      >
                        Manage Tickets
                      </Link>
                    </li>
                    {isAdmin && (
                      <li>
                        <Link
                          to="/admin"
                          className="transition-colors hover:text-white hover:underline"
                        >
                          Admin Dashboard
                        </Link>
                      </li>
                    )}
                  </>
                )}
                <li>
                  <Link
                    to="/events?availableOnly=true"
                    className="transition-colors hover:text-white hover:underline"
                  >
                    Available Events
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#F8EDF1]/70 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Incubyte Event Booking. All rights reserved.</p>
          <p>Engineered with Craftsmanship, SOLID Architecture &amp; TDD.</p>
        </div>
      </div>
    </footer>
  );
}
