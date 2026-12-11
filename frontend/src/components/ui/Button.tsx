import { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#701C35] text-white border-transparent shadow-xs hover:bg-[#4A1024] focus-visible:ring-[#701C35]',
  secondary:
    'bg-[#35101D] text-white border-transparent shadow-xs hover:bg-[#4A1024] focus-visible:ring-[#701C35]',
  outline:
    'bg-white text-[#241A1E] border-[#EAE2E5] hover:bg-[#F8EDF1] hover:border-[#922D4D]/40 hover:text-[#701C35] focus-visible:ring-[#701C35]',
  danger:
    'bg-[#BE123C] text-white border-transparent hover:bg-[#9F1239] focus-visible:ring-rose-600',
  ghost:
    'bg-transparent text-[#241A1E] border-transparent hover:bg-[#F8EDF1] hover:text-[#701C35] focus-visible:ring-[#701C35]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm sm:text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={Boolean(disabled) || isLoading}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
