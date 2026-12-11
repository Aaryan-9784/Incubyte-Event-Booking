import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  TicketCheck,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LoginFormValues, loginSchema } from '../../schemas/auth.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';

interface AuthRedirectState {
  from?: string;
  tickets?: number;
}

function getSafeReturnPath(rawFrom: string | undefined): string | null {
  if (!rawFrom || !rawFrom.startsWith('/') || rawFrom.startsWith('//')) {
    return null;
  }
  return rawFrom;
}

const loginHighlights = [
  {
    icon: <TicketCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'Transactional Seat Protection',
    detail: 'Atomic capacity checks keep confirmed ticket counts accurate.',
  },
  {
    icon: <CalendarCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'Instant Booking Access',
    detail: 'Inspect upcoming tickets, pricing snapshots, and cancel eligibility.',
  },
  {
    icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'HttpOnly Cookie & CSRF Security',
    detail: 'Hardened session authentication across desktop and mobile browsers.',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const authState = (location.state as AuthRedirectState | null) ?? null;
  const requestedPath = getSafeReturnPath(authState?.from);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values);
      showToast({
        variant: 'success',
        title: `Welcome back, ${user.name}`,
      });
      const destination = requestedPath ?? (user.role === 'ADMIN' ? '/admin' : '/events');
      void navigate(destination, {
        replace: true,
        state: authState?.tickets ? { tickets: authState.tickets } : undefined,
      });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Invalid email or password'));
    }
  };

  return (
    <AuthSplitLayout
      eyebrow="Member Access"
      headline="Welcome back to unforgettable live experiences."
      subtitle="Sign in to view your tickets, track live seat availability, and manage upcoming bookings."
      highlights={loginHighlights}
    >
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#922D4D]/20 bg-[#F8EDF1] text-[#701C35]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Account Sign In
          </span>
        </div>

        <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-[1.75rem]">
          Sign in to your account
        </h1>
        <p className="mt-1.5 text-sm text-[#766A70]">
          Discover upcoming events and manage your ticket bookings.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-4">
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="bg-[#FCFAFB] focus:bg-white"
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#241A1E]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            className="bg-[#FCFAFB] focus:bg-white"
            error={errors.password?.message}
            rightAdornment={
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => {
                  setShowPassword((prev) => !prev);
                }}
                className="rounded-lg p-1 text-[#766A70] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('password')}
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" isLoading={isSubmitting}>
          Sign in
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="mt-6 border-t border-[#EAE2E5] pt-5 text-center text-sm text-[#766A70]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          state={authState}
          className="font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
        >
          Create one
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
