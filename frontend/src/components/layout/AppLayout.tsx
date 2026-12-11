import { ReactNode } from 'react';
import { ToastContainer } from '../common/ToastContainer';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F8] text-[#241A1E]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      <Footer />
      <ToastContainer />
    </div>
  );
}
