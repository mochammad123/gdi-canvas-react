import clsx from 'clsx';
import React, { useEffect, useRef, useState } from 'react';
import { MOTION_MS } from './motion';
import { presenceState, usePresence } from './use-presence';

export type MenuItem = {
  key: string;
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

export type MenuSeparator = { key: string; separator: true };

export type MenuEntry = MenuItem | MenuSeparator;

const isSeparator = (entry: MenuEntry): entry is MenuSeparator => 'separator' in entry;

export type DropdownProps = {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  entries: MenuEntry[];
  align?: 'left' | 'right';
  ariaLabel?: string;
  className?: string;
  menuWidth?: number;
};

export const Dropdown: React.FC<DropdownProps> = ({ trigger, entries, align = 'left', ariaLabel, className, menuWidth = 240 }) => {
  const [open, setOpen] = useState(false);
  const { mounted: menuMounted, visible: menuVisible } = usePresence(open, MOTION_MS.popover);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={clsx('relative shrink-0', className)}>
      {trigger({ open, toggle: () => setOpen((prev) => !prev) })}
      {menuMounted && (
        <div
          role="menu"
          aria-label={ariaLabel}
          data-state={presenceState(menuVisible)}
          style={{ width: menuWidth, transformOrigin: align === 'right' ? 'top right' : 'top left' }}
          className={clsx(
            'ui-popover scroll-thin absolute top-[calc(100%+6px)] z-70 max-h-[70vh] overflow-y-auto rounded-card border border-ink-200 bg-ink-0 py-1 shadow-e2 motion-reduce:transition-none',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {entries.map((entry) =>
            isSeparator(entry) ? (
              <div key={entry.key} className="my-1 h-px bg-ink-100" role="separator" />
            ) : (
              <button
                key={entry.key}
                type="button"
                role="menuitem"
                disabled={entry.disabled}
                onClick={() => {
                  entry.onSelect();
                  setOpen(false);
                }}
                className={clsx(
                  'flex w-full items-center gap-2 px-3 py-2 text-left font-ui text-[12px] outline-none transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400',
                  entry.disabled
                    ? 'cursor-not-allowed text-ink-300'
                    : entry.danger
                      ? 'text-danger-500 hover:bg-danger-surface'
                      : 'text-ink-700 hover:bg-ink-50'
                )}
              >
                {entry.icon && <span className="shrink-0 text-ink-500">{entry.icon}</span>}
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                {entry.hint && <span className="shrink-0 font-num text-[10px] text-ink-400">{entry.hint}</span>}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};
