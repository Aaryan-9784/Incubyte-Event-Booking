import { ReactNode } from 'react';
import { ToastContainer } from '../common/ToastContainer';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        Incubyte Event Ticket Booking System — Built with Craftsmanship &amp; TDD
      </footer>
      <ToastContainer />
    </div>
  );
}
