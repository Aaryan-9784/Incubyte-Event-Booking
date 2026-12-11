import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ForgotPasswordFormValues, forgotPasswordSchema } from '../../schemas/auth.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { authService } from '../../services/auth/authService';
import { ForgotPasswordPayload } from '../../types/auth';

const forgotHighlights = [
  {
    icon: <Clock className="h-4 w-4" aria-hidden="true" />,
    title: '15-Minute Expiration Window',
    detail: 'Reset links expire automatically shortly after issuance for safety.',
  },
  {
    icon: <KeyRound className="h-4 w-4" aria-hidden="true" />,
    title: 'SHA-256 Single-Use Token',
    detail: 'Plaintext tokens are never persisted and invalidate once redeemed.',
  },
  {
    icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    title: 'Bookings Stay Preserved',
    detail: 'Your upcoming tickets and booking history remain intact throughout.',
  },
];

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
    <AuthSplitLayout
      eyebrow="Account Recovery"
      headline="Regain secure access to your bookings."
      subtitle="Enter your registered email address and we will issue a single-use password reset link."
      highlights={forgotHighlights}
    >
      <Link
        to="/login"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#766A70] transition-colors hover:text-[#701C35]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to sign in
      </Link>

      <div className="mb-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#922D4D]/20 bg-[#F8EDF1] text-[#701C35]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
            Reset Request
          </span>
        </div>

        <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[#241A1E] sm:text-[1.75rem]">
          Forgot your password?
        </h1>
        <p className="mt-1.5 text-sm text-[#766A70]">
          Enter the email associated with your account to receive a reset link.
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

      {submittedResult ? (
        <div
          role="status"
          className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-5 text-sm text-emerald-950"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <h2 className="font-bold">Check your email</h2>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                If an account exists for that email address, a password reset link has been issued
                with a 15-minute expiration.
              </p>
            </div>
          </div>

          {submittedResult.previewResetUrl && (
            <div className="rounded-xl border border-[#922D4D]/25 bg-white p-3.5 text-xs">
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
                className="mt-1.5 inline-block font-semibold text-[#701C35] underline hover:text-[#4A1024]"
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

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Send reset link
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-[#EAE2E5] pt-5 text-center text-sm text-[#766A70]">
        Remembered your password?{' '}
        <Link
          to="/login"
          className="font-bold text-[#701C35] transition-colors hover:text-[#4A1024] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </AuthSplitLayout>
  );
}
