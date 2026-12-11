import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../hooks/useToast';
import { ResetPasswordFormValues, resetPasswordSchema } from '../../schemas/auth.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { authService } from '../../services/auth/authService';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';
  const { showToast } = useToast();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetCompleted, setResetCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: initialToken,
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      await authService.resetPassword({
        token: values.token,
        password: values.password,
      });
      setResetCompleted(true);
      showToast({
        variant: 'success',
        title: 'Password updated',
        description: 'You can now sign in using your new password.',
      });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Password reset link is invalid or has expired.'));
    }
  };

  return (
    <div className="animate-fade-up mx-auto max-w-5xl py-4 sm:py-8">
      <Card className="grid grid-cols-1 overflow-hidden shadow-[0_20px_50px_-24px_rgba(53,16,29,0.28)] lg:grid-cols-12">
        {/* Left Maroon Brand Panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-linear-to-br from-[#701C35] via-[#4A1024] to-[#35101D] p-8 text-white sm:p-10 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-[#922D4D]/35 blur-xl"
          />

          <div className="relative space-y-6">
            <Link to="/" className="inline-flex">
              <BrandLogo variant="horizontal" theme="white" size="md" />
            </Link>
            <div className="space-y-3 pt-2">
              <p className="text-xs font-bold tracking-[0.18em] text-[#F8EDF1]/75 uppercase">
                Choose New Password
              </p>
              <h2 className="font-display text-2xl leading-tight font-extrabold sm:text-3xl">
                Secure your INCUBYTE account.
              </h2>
              <p className="text-sm leading-relaxed text-[#F8EDF1]/85">
                Pick a strong password you haven&apos;t used elsewhere to regain immediate access to
                upcoming events and bookings.
              </p>
            </div>
          </div>

          <div className="relative mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-[#F8EDF1]/90">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Minimum 8 characters with instant bcrypt hashing</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Previous reset link invalidates immediately after use</span>
            </div>
          </div>
        </div>

        {/* Right White Reset Form Panel */}
        <div className="bg-white p-6 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-md">
            <Link
              to="/login"
              className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#766A70] transition-colors hover:text-[#701C35]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sign in
            </Link>

            <div className="mb-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="font-display mt-4 text-2xl font-extrabold text-[#241A1E]">
                Set a new password
              </h1>
              <p className="mt-1 text-sm text-[#766A70]">
                Enter and confirm your new password below.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                <p>{serverError}</p>
                <Link
                  to="/forgot-password"
                  className="mt-1.5 inline-block text-xs font-bold text-[#701C35] underline"
                >
                  Request a new reset link →
                </Link>
              </div>
            )}

            {resetCompleted ? (
              <div
                role="status"
                className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-950"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-bold">Password reset complete</h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                      Your password has been updated. Sign in with your new credentials to access
                      your account.
                    </p>
                  </div>
                </div>
                <Link to="/login" className="inline-block">
                  <Button variant="primary" size="md">
                    Sign in with new password
                  </Button>
                </Link>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(onSubmit)(e)}
                noValidate
                className="space-y-4"
              >
                {!initialToken && (
                  <Input
                    label="Reset token"
                    type="text"
                    placeholder="Paste token from reset email"
                    error={errors.token?.message}
                    {...register('token')}
                  />
                )}

                <Input
                  label="New password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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
                  label="Confirm new password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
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

                <Button type="submit" size="lg" className="mt-2 w-full" isLoading={isSubmitting}>
                  Update password
                </Button>
              </form>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
