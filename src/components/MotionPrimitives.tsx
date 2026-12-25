import React, { useEffect } from 'react';

export const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

export const APPLE_SNAP_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 38,
};

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

interface AppleModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  disableBackdropClose?: boolean;
}

export const AppleModal: React.FC<AppleModalProps> = ({
  isOpen,
  onClose,
  maxWidthClass = 'max-w-lg',
  children,
  ariaLabel,
  disableBackdropClose = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableBackdropClose) {
        onClose();
      }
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
        if (!disableBackdropClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 dark:bg-slate-950/60 animate-drawer-backdrop"
      style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto bg-white/95 dark:bg-[#171d27]/95 border border-slate-200/80 dark:border-white/10 rounded-[22px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.22)] animate-modal-pop`}
      >
        {children}
      </div>
    </div>
  );
};

interface PageTransitionProps {
  routeKey: string;
  className?: string;
  children: React.ReactNode;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  routeKey,
  className = '',
  children,
}) => {
  return (
    <div key={routeKey} className={`animate-soft-enter ${className}`}>
      {children}
    </div>
  );
};
