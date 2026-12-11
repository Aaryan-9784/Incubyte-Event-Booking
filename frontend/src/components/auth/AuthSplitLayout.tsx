import { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../brand/BrandLogo';

export interface AuthHighlightItem {
  icon: ReactNode;
  title: string;
  detail: string;
}

interface AuthSplitLayoutProps {
  eyebrow: string;
  headline: string;
  subtitle: string;
  highlights: AuthHighlightItem[];
  children: ReactNode;
}

export function AuthSplitLayout({
  eyebrow,
  headline,
  subtitle,
  highlights,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="animate-fade-up grid w-full flex-1 grid-cols-1 lg:h-dvh lg:overflow-hidden lg:grid-cols-12">
      {/* Left Architectural Deep Maroon Showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-[#6A1931] via-[#4A1024] to-[#2B0A16] px-10 py-10 text-white lg:col-span-5 lg:flex xl:px-12">
        {/* Geometric architectural background motif */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 800"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        >
          <circle cx="520" cy="90" r="240" fill="#922D4D" fillOpacity="0.28" />
          <circle cx="80" cy="720" r="220" fill="#922D4D" fillOpacity="0.22" />
          <path
            d="M-40 520 Q 180 410 380 490 T 660 420"
            stroke="#F8EDF1"
            strokeOpacity="0.2"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M-40 565 Q 200 455 410 535 T 660 475"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="1"
            fill="none"
          />
          <rect
            x="380"
            y="550"
            width="175"
            height="104"
            rx="16"
            fill="#FFFFFF"
            fillOpacity="0.06"
            stroke="#F8EDF1"
            strokeOpacity="0.18"
          />
        </svg>

        <div className="relative space-y-6">
          <Link to="/" className="inline-flex transition-opacity hover:opacity-90">
            <BrandLogo variant="horizontal" theme="white" size="md" />
          </Link>

          <div className="space-y-3 pt-4">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-[#F8EDF1] uppercase backdrop-blur-xs">
              {eyebrow}
            </span>
            <h2 className="font-display text-3xl leading-[1.15] font-extrabold tracking-tight text-white xl:text-[2.15rem]">
              {headline}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#F8EDF1]/85">{subtitle}</p>
          </div>
        </div>

        {/* Floating frosted highlights card */}
        <div className="relative rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-sm">
          <div className="space-y-4">
            {highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#F8EDF1]">
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="text-xs leading-relaxed text-[#F8EDF1]/75">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Pure White Interactive Canvas */}
      <section className="relative flex flex-col items-center justify-center bg-white px-5 py-7 sm:px-10 lg:col-span-7 lg:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-56 w-56 rounded-bl-full bg-[#F8EDF1]/55"
        />

        {/* Top navigation row inside standalone auth screen */}
        <div className="relative mb-6 flex w-full max-w-[430px] items-center justify-between lg:absolute lg:top-6 lg:right-8 lg:left-8 lg:mb-0 lg:w-auto lg:max-w-none">
          <Link to="/" className="inline-flex lg:hidden">
            <BrandLogo variant="horizontal" theme="maroon" size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE2E5] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#766A70] shadow-2xs transition-colors hover:border-[#922D4D]/40 hover:bg-[#F8EDF1] hover:text-[#701C35] lg:ml-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="relative w-full max-w-[430px]">{children}</div>
      </section>
    </div>
  );
}
