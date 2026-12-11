import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarCheck, Eye, EyeOff, Lock, ShieldCheck, TicketCheck } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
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
    <div className="animate-fade-up w-full max-w-4xl">
      <Card className="grid grid-cols-1 overflow-hidden shadow-[0_20px_50px_-24px_rgba(53,16,29,0.28)] lg:grid-cols-12">
        {/* Left Maroon Brand Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-6 text-white sm:p-8 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -bottom-14 h-52 w-52 rounded-full bg-[#922D4D]/35 blur-xl"
          />

          <div className="relative space-y-4">
            <Link to="/" className="inline-flex">
              <BrandLogo variant="horizontal" theme="white" size="sm" />
            </Link>
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold tracking-[0.18em] text-[#F8EDF1]/75 uppercase">
                Member Access
              </p>
              <h2 className="font-display text-2xl leading-tight font-extrabold">
                Welcome back to unforgettable experiences.
              </h2>
              <p className="text-sm leading-relaxed text-[#F8EDF1]/85">
                Access your reserved tickets, track live seat availability, and manage upcoming
                event bookings seamlessly.
              </p>
            </div>
          </div>

          <div className="relative mt-6 space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#F8EDF1]/90">
            <div className="flex items-center gap-2.5">
              <TicketCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Instant ticket confirmation with locked capacity</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Self-service cancellations before events begin</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Protected with HttpOnly cookie &amp; CSRF security</span>
            </div>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div className="flex items-center bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <h1 className="font-display mt-3 text-2xl font-extrabold text-[#241A1E]">
                Sign in to your account
              </h1>
              <p className="mt-1 text-sm text-[#766A70]">
                Discover upcoming events and manage your ticket bookings.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
              >
                {serverError}
              </div>
            )}

            <form
              onSubmit={(e) => void handleSubmit(onSubmit)(e)}
              noValidate
              className="space-y-3.5"
            >
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="py-2"
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="py-2"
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

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" size="md" className="w-full py-2.5" isLoading={isSubmitting}>
                Sign in
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-[#766A70]">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                state={authState}
                className="font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
