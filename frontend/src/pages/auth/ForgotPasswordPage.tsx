import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { ForgotPasswordFormValues, forgotPasswordSchema } from '../../schemas/auth.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { authService } from '../../services/auth/authService';
import { ForgotPasswordPayload } from '../../types/auth';

export function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<ForgotPasswordPayload | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    try {
      const result = await authService.forgotPassword(values.email);
      setSubmittedResult(result);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to process password reset request'));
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
                Account Recovery
              </p>
              <h2 className="font-display text-2xl leading-tight font-extrabold">
                Regain secure access to your bookings.
              </h2>
              <p className="text-sm leading-relaxed text-[#F8EDF1]/85">
                Enter your registered email address and we will issue a single-use password reset
                link.
              </p>
            </div>
          </div>

          <div className="relative mt-6 space-y-2.5 border-t border-white/15 pt-5 text-xs text-[#F8EDF1]/90">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset links automatically expire after 15 minutes</span>
            </div>
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>SHA-256 hashed single-use token verification</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Existing tickets and bookings remain untouched</span>
            </div>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div className="flex items-center bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <Link
              to="/login"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#766A70] transition-colors hover:text-[#701C35]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sign in
            </Link>

            <div className="mb-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8EDF1] text-[#701C35]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <h1 className="font-display mt-3 text-2xl font-extrabold text-[#241A1E]">
                Forgot your password?
              </h1>
              <p className="mt-1 text-sm text-[#766A70]">
                Enter the email associated with your account to receive a reset link.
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

            {submittedResult ? (
              <div
                role="status"
                className="space-y-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-bold">Check your email</h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                      If an account exists for that email address, a password reset link has been
                      issued with a 15-minute expiration.
                    </p>
                  </div>
                </div>

                {submittedResult.previewResetUrl && (
                  <div className="rounded-xl border border-[#922D4D]/25 bg-white p-3 text-xs">
                    <p className="font-bold text-[#701C35]">Local Development Reset Preview</p>
                    <Link
                      to={(() => {
                        try {
                          const url = new URL(submittedResult.previewResetUrl);
                          return `${url.pathname}${url.search}`;
                        } catch {
                          return submittedResult.previewResetUrl;
                        }
                      })()}
                      className="mt-1 inline-block font-semibold text-[#701C35] underline hover:text-[#4A1024]"
                    >
                      Continue to Reset Password →
                    </Link>
                  </div>
                )}

                <div>
                  <Link to="/login">
                    <Button variant="outline" size="sm">
                      Return to Sign in
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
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

                <Button type="submit" size="md" className="w-full py-2.5" isLoading={isSubmitting}>
                  Send reset link
                </Button>
              </form>
            )}

            <p className="mt-5 text-center text-sm text-[#766A70]">
              Remembered your password?{' '}
              <Link
                to="/login"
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
