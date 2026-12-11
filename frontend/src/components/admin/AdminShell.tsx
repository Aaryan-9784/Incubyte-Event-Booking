import { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Calendar, LayoutDashboard, PlusCircle, ShieldCheck, ExternalLink } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface AdminShellProps {
  children: ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const { user } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#701C35] text-white shadow-xs'
        : 'text-[#766A70] hover:bg-[#F8EDF1] hover:text-[#701C35]'
    }`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <div className="rounded-2xl border border-[#EAE2E5] bg-white p-4 shadow-2xs lg:sticky lg:top-24">
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#EAE2E5] pb-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-[0.14em] text-[#701C35] uppercase">
                Admin Console
              </p>
              <p className="truncate text-sm font-bold text-[#241A1E]">
                {user?.name ?? 'Administrator'}
              </p>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto lg:flex-col">
            <NavLink to="/admin" end className={linkClass}>
              <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
              Overview
            </NavLink>
            <NavLink to="/admin/events" end className={linkClass}>
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              Manage Events
            </NavLink>
            <NavLink to="/admin/events/new" className={linkClass}>
              <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Create Event
            </NavLink>
          </nav>

          <div className="mt-4 hidden border-t border-[#EAE2E5] pt-4 lg:block">
            <Link
              to="/events"
              className="flex items-center justify-between rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3.5 py-2.5 text-xs font-semibold text-[#701C35] transition-colors hover:border-[#922D4D]/40 hover:bg-[#F8EDF1]"
            >
              <span>Public Catalog</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:col-span-9">{children}</div>
    </div>
  );
}
