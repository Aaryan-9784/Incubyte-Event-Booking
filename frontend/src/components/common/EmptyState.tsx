import { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#EAE2E5] bg-white px-6 py-12 text-center shadow-2xs">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EDF1] text-[#701C35]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-[#241A1E]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#766A70]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
