import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, ChevronDown, Home, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BrandLogo } from '../brand/BrandLogo';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!profileMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileMenuOpen]);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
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
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={`${user.name} profile menu`}
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                }}
                className={`flex items-center gap-2.5 rounded-full border py-1.5 pl-2 pr-3 text-left transition-all ${
                  profileMenuOpen
                    ? 'border-[#701C35]/40 bg-[#F8EDF1]/80 ring-2 ring-[#701C35]/15'
                    : 'border-[#EAE2E5] bg-[#FCFAFB] hover:border-[#701C35]/30 hover:bg-[#F8EDF1]/60'
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#701C35] text-xs font-bold tracking-wide text-white">
                  {getUserInitials(user.name)}
                </span>
                <span className="max-w-[140px] truncate text-sm font-semibold text-[#241A1E]">
                  {user.name}
                </span>
                <Badge variant={user.role === 'ADMIN' ? 'primary' : 'neutral'}>{user.role}</Badge>
                <ChevronDown
                  className={`h-4 w-4 text-[#766A70] transition-transform duration-200 ${
                    profileMenuOpen ? 'rotate-180 text-[#701C35]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Profile options"
                  className="animate-scale-in absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-2xl border border-[#EAE2E5] bg-white p-2 shadow-lg ring-1 ring-black/5"
                >
                  <div className="flex items-center gap-3 rounded-xl bg-[#FCFAFB] px-3 py-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#701C35] text-xs font-bold tracking-wide text-white">
                      {getUserInitials(user.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#241A1E]">{user.name}</p>
                      <p className="truncate text-xs text-[#766A70]">{user.email}</p>
                    </div>
                  </div>

                  <div className="my-1.5 border-t border-[#EAE2E5]" />

                  <div className="flex flex-col gap-0.5">
                    <Link
                      to="/my-bookings"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                      }}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#241A1E] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
                    >
                      <Ticket className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                      My Bookings
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                        }}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#241A1E] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
                        Admin Dashboard
                      </Link>
                    )}
                  </div>

                  <div className="my-1.5 border-t border-[#EAE2E5]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#B42318] transition-colors hover:bg-[#FEF3F2]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              )}
            </div>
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
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FCFAFB] p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#701C35] text-xs font-bold tracking-wide text-white">
                    {getUserInitials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-[#241A1E]">{user.name}</p>
                      <Badge variant={user.role === 'ADMIN' ? 'primary' : 'neutral'}>
                        {user.role}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-[#766A70]">{user.email}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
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
