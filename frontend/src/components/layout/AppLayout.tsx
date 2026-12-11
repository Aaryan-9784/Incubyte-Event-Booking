import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ToastContainer } from '../common/ToastContainer';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

const FULLSCREEN_AUTH_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isFullscreenAuth = FULLSCREEN_AUTH_ROUTES.has(pathname);

  return (
    <div
      className={`flex flex-col text-[#241A1E] ${
        isFullscreenAuth ? 'min-h-dvh bg-white' : 'min-h-screen bg-[#F8F7F8]'
      }`}
    >
      {!isFullscreenAuth && <Navbar />}
      <main
        className={
          isFullscreenAuth
            ? 'flex w-full flex-1 flex-col'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8'
        }
      >
        {children}
      </main>
      {!isFullscreenAuth && <Footer />}
      <ToastContainer />
    </div>
  );
}
