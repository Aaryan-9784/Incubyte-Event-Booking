import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  TicketCheck,
  UserPlus,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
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

const registerHighlights = [
  {
    icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
    title: 'Discover Curated Events',
    detail: 'Search conferences, concerts, workshops, and seminars by venue or budget.',
  },
  {
    icon: <TicketCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'Locked Ticket Pricing',
    detail: 'Server-calculated booking receipts preserved clearly in My Bookings.',
  },
  {
    icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'Encrypted Account Protection',
    detail: 'Passwords hashed with bcrypt and protected against replay attacks.',
  },
];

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
    <AuthSplitLayout
      eyebrow="Start Booking Today"
      headline="Reserve seats for the experiences you love."
      subtitle="Create your free account in seconds to explore live upcoming events and confirm bookings."
      highlights={registerHighlights}
    >
      <div className="mb-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#922D4D]/20 bg-[#F8EDF1] text-[#701C35]">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            New Account
          </span>
        </div>

        <h1 className="font-display mt-3.5 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-[1.75rem]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[#766A70]">
          Register to book tickets and manage upcoming events.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-3.5">
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Aryan Patel"
          className="bg-[#FCFAFB] focus:bg-white"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="aryan@example.com"
          className="bg-[#FCFAFB] focus:bg-white"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 8 characters"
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

          <Input
            label="Confirm password"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter password"
            className="bg-[#FCFAFB] focus:bg-white"
            error={errors.confirmPassword?.message}
            rightAdornment={
              <button
                type="button"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                onClick={() => {
                  setShowConfirmPassword((prev) => !prev);
                }}
                className="rounded-lg p-1 text-[#766A70] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('confirmPassword')}
          />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" isLoading={isSubmitting}>
          Create account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <div className="mt-5 border-t border-[#EAE2E5] pt-4 text-center text-sm text-[#766A70]">
        Already have an account?{' '}
        <Link
          to="/login"
          state={authState}
          className="font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
