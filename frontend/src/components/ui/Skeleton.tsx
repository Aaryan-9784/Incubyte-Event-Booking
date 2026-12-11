interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse rounded-lg bg-[#EAE2E5]/80 ${className}`} aria-hidden="true" />
  );
}
