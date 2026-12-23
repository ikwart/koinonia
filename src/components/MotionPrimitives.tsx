import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: APPLE_EASE }}
          onClick={(e) => {
            if (!disableBackdropClose && e.target === e.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.26, ease: APPLE_EASE }}
            className={`w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.1] rounded-[22px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.28)]`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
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
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
