import {
  forwardRef,
  SelectHTMLAttributes,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    error,
    options,
    placeholder,
    id,
    className = '',
    value,
    defaultValue,
    disabled,
    onChange,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? props.name ?? generatedId;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(() => {
    if (value !== undefined) return String(value);
    if (defaultValue !== undefined) return String(defaultValue);
    if (placeholder !== undefined) return '';
    return options[0]?.value ?? '';
  });

  useImperativeHandle(ref, () => selectRef.current as HTMLSelectElement);

  const currentValue = isControlled ? String(value) : internalValue;

  useEffect(() => {
    if (!isControlled && selectRef.current) {
      setInternalValue(selectRef.current.value);
    }
  }, [isControlled, options]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const allOptions: SelectOption[] =
    placeholder !== undefined ? [{ value: '', label: placeholder }, ...options] : options;

  const selectedOption: SelectOption | undefined =
    allOptions.find((opt) => opt.value === currentValue) ??
    (allOptions.length > 0 ? allOptions[0] : undefined);

  const handleSelectOption = (nextValue: string) => {
    setIsOpen(false);
    if (!isControlled) {
      setInternalValue(nextValue);
    }

    const selectEl = selectRef.current;
    if (selectEl) {
      selectEl.value = nextValue;
      onChange?.({
        target: selectEl,
        currentTarget: selectEl,
      } as unknown as React.ChangeEvent<HTMLSelectElement>);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold text-[#241A1E]">
          {label}
        </label>
      )}

      <select
        ref={selectRef}
        id={selectId}
        tabIndex={-1}
        aria-invalid={Boolean(error)}
        disabled={disabled}
        value={isControlled ? value : undefined}
        defaultValue={!isControlled ? defaultValue : undefined}
        onChange={(e) => {
          if (!isControlled) {
            setInternalValue(e.target.value);
          }
          onChange?.(e);
        }}
        className="sr-only"
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
          }
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition-all focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F8F7F8] disabled:text-[#766A70] ${
          isOpen
            ? 'border-[#701C35] ring-2 ring-[#701C35]/15'
            : error
              ? 'border-rose-500'
              : 'border-[#EAE2E5] hover:border-[#701C35]/40'
        } ${className}`}
      >
        <span
          className={`truncate ${
            selectedOption?.value === '' ? 'text-[#766A70]' : 'font-medium text-[#241A1E]'
          }`}
        >
          {selectedOption?.label ?? placeholder ?? ''}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#766A70] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#701C35]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-label={label ?? 'Options'}
          className="animate-scale-in absolute right-0 left-0 z-50 mt-1.5 max-h-60 overflow-auto rounded-2xl border border-[#EAE2E5] bg-white p-1.5 shadow-xl ring-1 ring-black/5"
        >
          {allOptions.map((opt) => {
            const isSelected = opt.value === currentValue;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  handleSelectOption(opt.value);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isSelected
                    ? 'bg-[#F8EDF1] font-semibold text-[#701C35]'
                    : 'text-[#241A1E] hover:bg-[#F8EDF1]/60 hover:text-[#701C35]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="h-4 w-4 shrink-0 text-[#701C35]" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
});
