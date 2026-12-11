import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ToastContainer } from '../common/ToastContainer';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

const COMPACT_AUTH_ROUTES = new Set(['/login', '/register', '/forgot-password']);

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isCompactAuthPage = COMPACT_AUTH_ROUTES.has(pathname);

  return (
    <div
      className={`flex flex-col bg-[#F8F7F8] text-[#241A1E] ${
        isCompactAuthPage ? 'min-h-dvh' : 'min-h-screen'
      }`}
    >
      <Navbar />
      <main
        className={
          isCompactAuthPage
            ? 'mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-3 sm:px-6 lg:px-8'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8'
        }
      >
        {children}
      </main>
      {!isCompactAuthPage && <Footer />}
      <ToastContainer />
    </div>
  );
}
