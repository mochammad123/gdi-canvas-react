import clsx from 'clsx';
import React, { useEffect } from 'react';
import { MOTION_MS } from './motion';
import { presenceState, usePresence } from './use-presence';

export type ModalShellProps = {
  open: boolean;
  onDismiss: () => void;
  children: React.ReactNode;
  panelClassName?: string;
  backdropClassName?: string;
  labelledBy?: string;
  describedBy?: string;
  ariaLabel?: string;
  panelRef?: React.Ref<HTMLDivElement>;
};

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onDismiss,
  children,
  panelClassName,
  backdropClassName,
  labelledBy,
  describedBy,
  ariaLabel,
  panelRef,
}) => {
  const { mounted, visible } = usePresence(open, MOTION_MS.modal);

  useEffect(() => {
    if (!mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div
      className={clsx(
        'ui-modal-backdrop fixed inset-0 z-110 flex items-center justify-center bg-brand-900/40 p-4 motion-reduce:transition-none',
        backdropClassName
      )}
      data-state={presenceState(visible)}
      onClick={onDismiss}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        data-state={presenceState(visible)}
        className={clsx('ui-modal-panel w-full rounded-sheet border border-ink-200 bg-ink-0 shadow-e3 motion-reduce:transition-none', panelClassName)}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};
