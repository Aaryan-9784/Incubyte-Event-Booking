import { useId } from 'react';
import { Briefcase, Code2, Compass, Drama, Mic2, Music, Trophy, Users } from 'lucide-react';
import { EventCategory } from '../../types/event';
import { formatCategoryLabel } from '../../utils/format';

interface EventCoverImageProps {
  category: EventCategory;
  name: string;
  eventCode?: string;
  className?: string;
  compact?: boolean;
}

const categoryConfig: Record<
  EventCategory,
  { gradientFrom: string; gradientTo: string; accent: string; tagline: string }
> = {
  CONFERENCE: {
    gradientFrom: '#4A1024',
    gradientTo: '#701C35',
    accent: '#922D4D',
    tagline: 'Keynote & Tech Summit',
  },
  CONCERT: {
    gradientFrom: '#35101D',
    gradientTo: '#701C35',
    accent: '#922D4D',
    tagline: 'Live Stage Performance',
  },
  WORKSHOP: {
    gradientFrom: '#701C35',
    gradientTo: '#4A1024',
    accent: '#F8EDF1',
    tagline: 'Hands-On Craft Session',
  },
  SEMINAR: {
    gradientFrom: '#4A1024',
    gradientTo: '#35101D',
    accent: '#922D4D',
    tagline: 'Executive Talk & Insights',
  },
  SPORTS: {
    gradientFrom: '#35101D',
    gradientTo: '#922D4D',
    accent: '#F8EDF1',
    tagline: 'Championship Fixture',
  },
  THEATER: {
    gradientFrom: '#4A1024',
    gradientTo: '#35101D',
    accent: '#F8EDF1',
    tagline: 'Stage Arts & Drama',
  },
  NETWORKING: {
    gradientFrom: '#701C35',
    gradientTo: '#35101D',
    accent: '#922D4D',
    tagline: 'Community & Founders',
  },
  OTHER: {
    gradientFrom: '#4A1024',
    gradientTo: '#701C35',
    accent: '#F8EDF1',
    tagline: 'Curated Experience',
  },
};

function CategoryIcon({ category }: { category: EventCategory }) {
  const cls = 'h-6 w-6 text-white';
  switch (category) {
    case 'CONFERENCE':
      return <Mic2 className={cls} aria-hidden="true" />;
    case 'CONCERT':
      return <Music className={cls} aria-hidden="true" />;
    case 'WORKSHOP':
      return <Code2 className={cls} aria-hidden="true" />;
    case 'SEMINAR':
      return <Briefcase className={cls} aria-hidden="true" />;
    case 'SPORTS':
      return <Trophy className={cls} aria-hidden="true" />;
    case 'THEATER':
      return <Drama className={cls} aria-hidden="true" />;
    case 'NETWORKING':
      return <Users className={cls} aria-hidden="true" />;
    default:
      return <Compass className={cls} aria-hidden="true" />;
  }
}

export function EventCoverImage({
  category,
  name,
  eventCode,
  className = '',
  compact = false,
}: EventCoverImageProps) {
  const gradId = useId();
  const cfg = categoryConfig[category];

  return (
    <div
      role="img"
      aria-label={`${formatCategoryLabel(category)} cover image for ${name}`}
      className={`relative overflow-hidden bg-[#35101D] select-none ${className}`}
    >
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={cfg.gradientFrom} />
            <stop offset="100%" stopColor={cfg.gradientTo} />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill={`url(#${gradId})`} />

        {/* Architectural geometric stage/venue curves */}
        <circle cx="530" cy="65" r="175" fill="#922D4D" fillOpacity="0.22" />
        <circle cx="530" cy="65" r="118" fill="#FFFFFF" fillOpacity="0.06" />
        <circle cx="110" cy="330" r="150" fill="#35101D" fillOpacity="0.48" />

        {/* Editorial light grid / soundwave arcs */}
        <path
          d="M0 285 Q180 215 360 270 T640 230"
          stroke="#F8EDF1"
          strokeOpacity="0.16"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M0 315 Q200 245 390 295 T640 265"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="1.5"
          fill="none"
        />

        {/* Subtle ticket stub motif */}
        <rect
          x="445"
          y="210"
          width="140"
          height="84"
          rx="12"
          fill="#FFFFFF"
          fillOpacity="0.08"
          stroke="#F8EDF1"
          strokeOpacity="0.22"
        />
        <line
          x1="540"
          y1="222"
          x2="540"
          y2="282"
          stroke="#F8EDF1"
          strokeOpacity="0.28"
          strokeDasharray="5 5"
        />
      </svg>

      {/* Center category visual lockup */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          {!compact && (
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs">
              {formatCategoryLabel(category)}
            </span>
          )}
          {eventCode && !compact && (
            <span className="rounded-lg border border-white/15 bg-[#35101D]/65 px-2.5 py-1 font-mono text-[11px] font-medium text-[#F8EDF1]">
              {eventCode}
            </span>
          )}
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 shadow-sm backdrop-blur-xs">
              <CategoryIcon category={category} />
            </span>
            {!compact && (
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#F8EDF1]/85 uppercase">
                  Incubyte Curated
                </p>
                <p className="text-sm font-bold text-white">{cfg.tagline}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
