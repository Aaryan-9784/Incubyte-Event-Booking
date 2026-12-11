import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#EAE2E5] bg-white px-6 py-12 text-center shadow-2xs"
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#701C35]" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-[#766A70]">{message}</p>
    </div>
  );
}
