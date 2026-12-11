import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Home,
  Info,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BrandLogo } from '../brand/BrandLogo';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    showToast({ variant: 'info', title: 'Signed out', description: 'Your session has ended.' });
    void navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#F8EDF1] text-[#701C35]'
        : 'text-[#766A70] hover:bg-[#F8EDF1]/70 hover:text-[#701C35]'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur-xs transition-shadow duration-200 ${
        isScrolled ? 'border-[#EAE2E5] shadow-md' : 'border-[#EAE2E5] shadow-2xs'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center transition-opacity hover:opacity-90">
          <BrandLogo variant="horizontal" theme="maroon" size="sm" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center justify-center gap-1 md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            <Calendar className="h-4 w-4" aria-hidden="true" />
            Explore Events
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            <Info className="h-4 w-4" aria-hidden="true" />
            About Us
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/my-bookings" className={navLinkClass}>
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My Bookings
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3 py-1.5">
                <UserIcon className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#241A1E]">{user.name}</span>
                <Badge variant={user.role === 'ADMIN' ? 'primary' : 'neutral'}>{user.role}</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-sm font-semibold text-[#241A1E] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
              >
                Login
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-[#701C35] transition-colors hover:bg-[#F8EDF1] md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => {
            setMobileMenuOpen((prev) => !prev);
          }}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="animate-scale-in border-t border-[#EAE2E5] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </NavLink>
            <NavLink
              to="/events"
              className={navLinkClass}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Explore Events
            </NavLink>
            <NavLink
              to="/about"
              className={navLinkClass}
              onClick={() => {
                setMobileMenuOpen(false);
              }}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              About Us
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/my-bookings"
                className={navLinkClass}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Dashboard
              </NavLink>
            )}
          </div>

          <div className="mt-4 border-t border-[#EAE2E5] pt-4">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#241A1E]">{user.name}</p>
                  <p className="text-xs text-[#766A70]">{user.role}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleLogout();
                  }}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex gap-2.5">
                <Link
                  to="/login"
                  className="flex-1"
                  onClick={() => {
                    setMobileMenuOpen(false);
                  }}
                >
                  <Button variant="outline" className="w-full" size="sm">
                    Login
                  </Button>
                </Link>
                <Link
                  to="/register"
                  className="flex-1"
                  onClick={() => {
                    setMobileMenuOpen(false);
                  }}
                >
                  <Button variant="primary" className="w-full" size="sm">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
