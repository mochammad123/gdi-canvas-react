import clsx from 'clsx';
import React from 'react';

const TRANSITION = 'transition-[width,transform,opacity] duration-200 ease-out motion-reduce:transition-none';

type AnimatedSidebarSlotProps = {
  open: boolean;
  side: 'left' | 'right';
  /** Lebar panel saat terbuka (desktop, px). */
  desktopWidthPx: number;
  /** Kelas lebar desktop alternatif (mis. w-84) — dipakai jika ada, menggantikan inline width. */
  desktopWidthClass?: string;
  className?: string;
  children: React.ReactNode;
};

export const AnimatedSidebarSlot: React.FC<AnimatedSidebarSlotProps> = ({ open, side, desktopWidthPx, desktopWidthClass, className, children }) => {
  const mobileSlide =
    side === 'left' ? (open ? 'max-xl:translate-x-0' : 'max-xl:-translate-x-full') : open ? 'max-xl:translate-x-0' : 'max-xl:translate-x-full';

  const desktopWidth = desktopWidthClass ? (open ? desktopWidthClass : 'xl:w-0') : undefined;

  return (
    <div
      className={clsx(
        'relative z-40 shrink-0 overflow-hidden',
        TRANSITION,
        'max-xl:absolute max-xl:inset-y-0 max-xl:w-[var(--panel-w)]',
        side === 'left' ? 'max-xl:left-0' : 'max-xl:right-0',
        mobileSlide,
        !open && 'max-xl:pointer-events-none',
        desktopWidthClass ? desktopWidth : open ? 'xl:w-[var(--panel-w)]' : 'xl:w-0',
        !open && 'xl:pointer-events-none',
        className
      )}
      style={{ ['--panel-w' as string]: `${desktopWidthPx}px` }}
      aria-hidden={!open}
    >
      {children}
    </div>
  );
};

export const AnimatedSidebarBackdrop: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => (
  <div
    className={clsx(
      'absolute inset-0 z-30 bg-brand-900/30 xl:hidden',
      'transition-opacity duration-200 ease-out motion-reduce:transition-none',
      visible ? 'opacity-100' : 'pointer-events-none opacity-0'
    )}
    aria-hidden={!visible}
    onClick={visible ? onClose : undefined}
  />
);
