import { useId } from 'react';

export interface BrandLogoProps {
  variant?: 'horizontal' | 'icon';
  theme?: 'maroon' | 'white';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const iconSizes = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

const titleSizes = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
};

const subtitleSizes = {
  sm: 'text-[9px]',
  md: 'text-[10px]',
  lg: 'text-[11px]',
};

export function BrandLogo({
  variant = 'horizontal',
  theme = 'maroon',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const gradId = useId();
  const isWhiteOnMaroon = theme === 'white';

  const emblem = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${iconSizes[size]} shrink-0`}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isWhiteOnMaroon ? '#FFFFFF' : '#701C35'} />
          <stop offset="100%" stopColor={isWhiteOnMaroon ? '#F8EDF1' : '#4A1024'} />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${gradId})`} />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="12.5"
        stroke={isWhiteOnMaroon ? '#EAE2E5' : '#922D4D'}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Calendar top binding tabs */}
      <rect
        x="19"
        y="15.5"
        width="5"
        height="6"
        rx="2"
        fill={isWhiteOnMaroon ? '#701C35' : '#F8EDF1'}
      />
      <rect
        x="40"
        y="15.5"
        width="5"
        height="6"
        rx="2"
        fill={isWhiteOnMaroon ? '#701C35' : '#F8EDF1'}
      />
      {/* Perforated Event Ticket Silhouette */}
      <path
        d="M12 25.5C12 23.567 13.567 22 15.5 22H48.5C50.433 22 52 23.567 52 25.5V29.1C50.067 29.44 48.6 31.12 48.6 33.15C48.6 35.18 50.067 36.86 52 37.2V41.5C52 43.433 50.433 45 48.5 45H15.5C13.567 45 12 43.433 12 41.5V37.2C13.933 36.86 15.4 35.18 15.4 33.15C15.4 31.12 13.933 29.44 12 29.1V25.5Z"
        fill={isWhiteOnMaroon ? '#701C35' : '#FFFFFF'}
      />
      {/* Experience diamond spark */}
      <path
        d="M25 28.2L29.9 33.15L25 38.1L20.1 33.15L25 28.2Z"
        fill={isWhiteOnMaroon ? '#FFFFFF' : '#701C35'}
      />
      {/* Stub perforation dots & slot */}
      <circle cx="39" cy="25.5" r="1.4" fill={isWhiteOnMaroon ? '#FFFFFF' : '#701C35'} />
      <rect
        x="37.8"
        y="29.8"
        width="2.4"
        height="6.7"
        rx="1.2"
        fill={isWhiteOnMaroon ? '#FFFFFF' : '#701C35'}
      />
      <circle cx="39" cy="40.8" r="1.4" fill={isWhiteOnMaroon ? '#FFFFFF' : '#701C35'} />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{emblem}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {emblem}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-[0.14em] ${titleSizes[size]} ${
            isWhiteOnMaroon ? 'text-white' : 'text-[#701C35]'
          }`}
        >
          INCUBYTE
        </span>
        <span
          className={`mt-1 font-semibold tracking-[0.22em] ${subtitleSizes[size]} ${
            isWhiteOnMaroon ? 'text-[#F8EDF1]/90' : 'text-[#766A70]'
          }`}
        >
          EVENT BOOKING
        </span>
      </span>
    </span>
  );
}
