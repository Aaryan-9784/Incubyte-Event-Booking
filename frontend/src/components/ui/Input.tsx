import { forwardRef, InputHTMLAttributes, ReactNode, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, rightAdornment, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? props.name ?? generatedId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-[#241A1E]">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#241A1E] placeholder-[#766A70]/70 shadow-2xs transition-colors focus:border-[#701C35] focus:outline-none focus:ring-2 focus:ring-[#701C35]/15 disabled:cursor-not-allowed disabled:bg-[#F8F7F8] ${
            error
              ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
              : 'border-[#EAE2E5]'
          } ${rightAdornment ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {rightAdornment && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightAdornment}
          </div>
        )}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#766A70]">{hint}</p>
      ) : null}
    </div>
  );
});
