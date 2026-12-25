import React, { useEffect, useRef, useState } from 'react';

/* Respects prefers-reduced-motion cleanly */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return reduced;
}

/* Smooth ease-out requestAnimationFrame counter from 0 to target */
export function useCountUp(target: number, durationMs = 720): number {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? target : 0);
  const previousRef = useRef(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(target);
      previousRef.current = target;
      return;
    }

    const startVal = previousRef.current;
    const delta = target - startVal;
    if (delta === 0) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease-out cubic deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + delta * eased);
      setDisplay(next);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        previousRef.current = target;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs, reduced]);

  return display;
}

/* IntersectionObserver reveal hook */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
}

/* Soft Spotlight Card with subtle cursor-tracking radial glow */
interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  onMouseMove,
  ...rest
}) => {
  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--spot-x', `${x}px`);
    e.currentTarget.style.setProperty('--spot-y', `${y}px`);
    onMouseMove?.(e);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

/* Animated inline SVG checkmark (stroke-dashoffset draw) */
export const AnimatedCheckIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M5 12.5l4.2 4.2L19 7" className="animate-check-draw" />
  </svg>
);

/* Animated SVG progress ring */
interface ProgressRingProps {
  value: number; // 0-100
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  trackClass?: string;
  label?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  size = 64,
  strokeWidth = 6,
  colorClass = 'text-indigo-600 dark:text-indigo-400',
  trackClass = 'text-slate-200/80 dark:text-slate-700/60',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setAnimatedPct(clamped));
    return () => window.cancelAnimationFrame(id);
  }, [clamped]);

  const dashOffset = circumference - (animatedPct / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={trackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={colorClass}
          style={{ transition: 'stroke-dashoffset 750ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      {label !== undefined && (
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold font-mono tabular-nums text-slate-800 dark:text-slate-100">
          {label}
        </span>
      )}
    </div>
  );
};

/* Tactile Animated Toggle Switch */
interface SoftToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export const SoftToggle: React.FC<SoftToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-250 disabled:opacity-50 ${
      checked
        ? 'bg-[#4f5bd5] border-[#4f5bd5] dark:bg-indigo-500 dark:border-indigo-500'
        : 'bg-slate-200/90 border-slate-300/70 dark:bg-slate-700/80 dark:border-slate-600/60'
    }`}
  >
    <span
      className="pointer-events-none inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm"
      style={{
        transform: checked ? 'translateX(21px)' : 'translateX(3px)',
        transition: 'transform 280ms cubic-bezier(0.34, 1.45, 0.64, 1)',
      }}
    />
  </button>
);

/* Shimmering Skeleton Loader Card */
export const SkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="soft-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full skeleton-shimmer shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-2/3 rounded-md skeleton-shimmer" />
            <div className="h-2.5 w-1/2 rounded-md skeleton-shimmer" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-2.5 w-full rounded-md skeleton-shimmer" />
          <div className="h-2.5 w-4/5 rounded-md skeleton-shimmer" />
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between">
          <div className="h-3 w-24 rounded-md skeleton-shimmer" />
          <div className="h-3 w-14 rounded-md skeleton-shimmer" />
        </div>
      </div>
    ))}
  </div>
);

/* Softly Animated Inline SVG Empty State Illustration */
interface EmptyStateIllustrationProps {
  variant?: 'people' | 'calendar' | 'chart' | 'groups';
  className?: string;
}

export const EmptyStateIllustration: React.FC<EmptyStateIllustrationProps> = ({
  variant = 'people',
  className = 'w-28 h-24',
}) => (
  <svg
    viewBox="0 0 120 96"
    fill="none"
    className={`mx-auto animate-float-gentle ${className}`}
    aria-hidden="true"
  >
    <ellipse cx="60" cy="82" rx="36" ry="6" fill="currentColor" className="text-slate-200/70 dark:text-slate-800/80" />
    {variant === 'calendar' ? (
      <>
        <rect x="24" y="20" width="72" height="54" rx="12" className="fill-indigo-50/90 dark:fill-indigo-950/50 stroke-indigo-200 dark:stroke-indigo-800" strokeWidth="1.5" />
        <path d="M24 36h72" className="stroke-indigo-200 dark:stroke-indigo-800" strokeWidth="1.5" />
        <circle cx="44" cy="28" r="3" className="fill-indigo-400/70" />
        <circle cx="76" cy="28" r="3" className="fill-indigo-400/70" />
        <rect x="38" y="47" width="12" height="10" rx="3" className="fill-indigo-200/80 dark:fill-indigo-700/60" />
        <rect x="54" y="47" width="12" height="10" rx="3" className="fill-emerald-200/90 dark:fill-emerald-700/60" />
        <rect x="70" y="47" width="12" height="10" rx="3" className="fill-rose-200/90 dark:fill-rose-700/60" />
      </>
    ) : variant === 'chart' ? (
      <>
        <rect x="22" y="18" width="76" height="56" rx="12" className="fill-slate-100/90 dark:fill-slate-800/60 stroke-slate-200 dark:stroke-slate-700" strokeWidth="1.5" />
        <rect x="36" y="48" width="10" height="16" rx="4" className="fill-indigo-200 dark:fill-indigo-700/70" />
        <rect x="55" y="34" width="10" height="30" rx="4" className="fill-indigo-400/80 dark:fill-indigo-500/80" />
        <rect x="74" y="42" width="10" height="22" rx="4" className="fill-emerald-300/90 dark:fill-emerald-500/70" />
      </>
    ) : variant === 'groups' ? (
      <>
        <circle cx="46" cy="42" r="11" className="fill-indigo-100 dark:fill-indigo-900/60 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <circle cx="74" cy="42" r="11" className="fill-emerald-100 dark:fill-emerald-900/50 stroke-emerald-300 dark:stroke-emerald-700" strokeWidth="1.5" />
        <path d="M28 70c2-11 10-16 18-16s16 5 18 16" className="fill-indigo-50 dark:fill-indigo-950/40 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M56 70c2-11 10-16 18-16s16 5 18 16" className="fill-emerald-50 dark:fill-emerald-950/30 stroke-emerald-300 dark:stroke-emerald-700" strokeWidth="1.5" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="60" cy="34" r="14" className="fill-indigo-100/90 dark:fill-indigo-900/50 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" />
        <path d="M36 70c3-14 12-20 24-20s21 6 24 20" className="fill-indigo-50/90 dark:fill-indigo-950/40 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="88" cy="24" r="4" className="fill-emerald-300/80 animate-sparkle" />
        <circle cx="32" cy="28" r="3" className="fill-indigo-300/80 animate-sparkle" style={{ animationDelay: '1.2s' }} />
      </>
    )}
  </svg>
);

/* Spring Slide-Over Frosted Glass Drawer */
interface SlideOverDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  maxWidthClass?: string;
  disableBackdropClose?: boolean;
  children: React.ReactNode;
}

export const SlideOverDrawer: React.FC<SlideOverDrawerProps> = ({
  isOpen,
  onClose,
  ariaLabel,
  maxWidthClass = 'max-w-xl',
  disableBackdropClose = false,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableBackdropClose) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose, disableBackdropClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (!disableBackdropClose && e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 dark:bg-slate-950/55 animate-drawer-backdrop"
      style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
    >
      <div
        className={`relative h-full w-full ${maxWidthClass} bg-white/92 dark:bg-[#151b26]/94 border-l border-slate-200/80 dark:border-white/10 shadow-[0_0_60px_rgba(15,23,42,0.14)] overflow-y-auto animate-drawer-panel`}
        style={{ backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}
      >
        {children}
      </div>
    </div>
  );
};

/* Soft Floating Toast */
export const SoftToast: React.FC<{ message: string | null; onDismiss?: () => void }> = ({
  message,
  onDismiss,
}) => {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-6 left-1/2 z-[60] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-slate-900/92 dark:bg-white/95 text-white dark:text-slate-900 text-xs font-semibold shadow-xl animate-toast-in"
      style={{ backdropFilter: 'blur(12px)' }}
    >
      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 dark:text-emerald-600 flex items-center justify-center shrink-0">
        <AnimatedCheckIcon className="w-3.5 h-3.5" />
      </span>
      <span className="whitespace-nowrap">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 text-[11px] opacity-70 hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
};
