import { Route, Routes } from 'react-router-dom';
import { Ticket } from 'lucide-react';

function FoundationPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <section className="max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400">
          <Ticket className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Incubyte Event Ticket Booking System
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Frontend engineering foundation initialized. Feature modules will be added in upcoming
          milestones.
        </p>
      </section>
    </main>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<FoundationPage />} />
      <Route path="*" element={<FoundationPage />} />
    </Routes>
  );
}
