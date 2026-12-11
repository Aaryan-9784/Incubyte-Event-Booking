import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastVariant } from '../../context/toastContextInstance';
import { useToast } from '../../hooks/useToast';

const variantStyles: Record<ToastVariant, string> = {
  success: 'border-emerald-200 bg-white text-[#241A1E] ring-1 ring-emerald-500/15',
  error: 'border-rose-200 bg-white text-[#241A1E] ring-1 ring-rose-500/15',
  info: 'border-[#922D4D]/30 bg-white text-[#241A1E] ring-1 ring-[#701C35]/15',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') {
    return <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />;
  }
  if (variant === 'error') {
    return <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />;
  }
  return <Info className="h-5 w-5 shrink-0 text-[#701C35]" aria-hidden="true" />;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:w-full"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`animate-scale-in flex items-start gap-3 rounded-2xl border p-4 shadow-xl ${variantStyles[toast.variant]}`}
        >
          <ToastIcon variant={toast.variant} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#241A1E]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-[#766A70]">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              dismissToast(toast.id);
            }}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-[#766A70] transition-colors hover:bg-[#F8EDF1] hover:text-[#701C35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
