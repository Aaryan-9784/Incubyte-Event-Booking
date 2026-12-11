import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { AccessDeniedPage } from '../../pages/AccessDeniedPage';
import { LoadingState } from '../common/LoadingState';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingState message="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnPath = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from: returnPath }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <AccessDeniedPage />;
  }

  return <>{children}</>;
}
