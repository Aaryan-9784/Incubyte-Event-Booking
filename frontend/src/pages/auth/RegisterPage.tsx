import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Sparkles, TicketCheck, UserPlus } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { RegisterFormValues, registerSchema } from '../../schemas/auth.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';

interface AuthRedirectState {
  from?: string;
  tickets?: number;
}

function getSafeReturnPath(rawFrom: string | undefined): string | null {
  if (
    !rawFrom ||
    !rawFrom.startsWith('/') ||
    rawFrom.startsWith('//') ||
    rawFrom.startsWith('/admin')
  ) {
    return null;
  }
  return rawFrom;
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const authState = (location.state as AuthRedirectState | null) ?? null;
  const destination = getSafeReturnPath(authState?.from) ?? '/events';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      showToast({
        variant: 'success',
        title: 'Account created',
        description: 'Welcome! You are now signed in.',
      });
      void navigate(destination, {
        replace: true,
        state: authState?.tickets ? { tickets: authState.tickets } : undefined,
      });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to create account'));
    }
  };

  return (
    <div className="animate-fade-up w-full max-w-4xl">
      <Card className="grid grid-cols-1 overflow-hidden shadow-[0_20px_50px_-24px_rgba(53,16,29,0.28)] lg:grid-cols-12">
        {/* Left Maroon Visual Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-6 text-white sm:p-8 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-52 w-52 rounded-full bg-[#922D4D]/35 blur-xl"
          />

          <div className="relative space-y-4">
            <Link to="/" className="inline-flex">
              <BrandLogo variant="horizontal" theme="white" size="sm" />
            </Link>
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold tracking-[0.18em] text-[#F8EDF1]/75 uppercase">
                Start Booking Today
              </p>
              <h2 className="font-display text-2xl leading-tight font-extrabold">
                Reserve seats for the experiences you love.
              </h2>
              <p className="text-sm leading-relaxed text-[#F8EDF1]/85">
                Create your account in seconds to book upcoming conferences, concerts, workshops,
                and community gatherings.
              </p>
            </div>
          </div>

          <div className="relative mt-6 space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#F8EDF1]/90">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Full access to live upcoming events &amp; categories</span>
            </div>
            <div className="flex items-center gap-2.5">
              <TicketCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Track confirmed tickets and prices locked at booking</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Encrypted passwords &amp; authenticated session protection</span>
            </div>
          </div>
        </div>

        {/* Right White Registration Form */}
        <div className="flex items-center bg-white p-6 sm:p-7 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-display text-xl font-extrabold text-[#241A1E] sm:text-2xl">
                  Create your account
                </h1>
                <p className="text-xs text-[#766A70] sm:text-sm">
                  Register to book tickets and manage upcoming events.
                </p>
              </div>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 sm:text-sm"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-3">
              <Input
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="Aryan Patel"
                className="py-2"
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="aryan@example.com"
                className="py-2"
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Min 8 chars"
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

                <Input
                  label="Confirm password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  className="py-2"
                  error={errors.confirmPassword?.message}
                  rightAdornment={
                    <button
                      type="button"
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      onClick={() => {
                        setShowConfirmPassword((prev) => !prev);
                      }}
                      className="rounded-lg p-1 text-[#766A70] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                  {...register('confirmPassword')}
                />
              </div>

              <Button
                type="submit"
                size="md"
                className="mt-1 w-full py-2.5"
                isLoading={isSubmitting}
              >
                Create account
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-[#766A70]">
              Already have an account?{' '}
              <Link
                to="/login"
                state={authState}
                className="font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
