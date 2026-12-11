import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#EAE2E5] bg-white shadow-[0_1px_3px_rgba(53,16,29,0.05)] transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  );
}
