import { useKnittoTheme } from '@knittotextile/react-ui';
import clsx from 'clsx';
import { Check, ChevronDown, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION_MS, presenceState, usePresence } from '../ui';

type ThemeMode = 'light' | 'dark' | 'system';

const LABELS: Record<ThemeMode, string> = {
  light: 'Terang',
  dark: 'Gelap',
  system: 'Sistem',
};

const MODE_ICONS: Record<ThemeMode, LucideIcon> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

type DesignerThemeToggleProps = {
  className?: string;
};

export const DesignerThemeToggle: React.FC<DesignerThemeToggleProps> = ({ className }) => {
  const { theme, setTheme, showSystemOption } = useKnittoTheme();
  const [open, setOpen] = useState(false);
  const { mounted: menuMounted, visible: menuVisible } = usePresence(open, MOTION_MS.popover);
  const containerRef = useRef<HTMLDivElement>(null);

  const modes: ThemeMode[] = showSystemOption ? ['light', 'dark', 'system'] : ['light', 'dark'];
  const CurrentIcon = MODE_ICONS[theme];
  const currentLabel = LABELS[theme];

  const closeMenu = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current?.contains(e.target as Node)) return;
      closeMenu();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeMenu]);

  const handleSelect = (mode: ThemeMode) => {
    setTheme(mode);
    closeMenu();
  };

  return (
    <div ref={containerRef} className={clsx('theme-toggle label-designer-theme-toggle', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Tema tampilan (${currentLabel})`}
        onClick={() => setOpen((prev) => !prev)}
        className="theme-toggle__trigger"
      >
        <CurrentIcon className="text-current" size={16} strokeWidth={2} aria-hidden />
        <span className="theme-toggle__trigger-label">{currentLabel}</span>
        <ChevronDown size={14} strokeWidth={2} className={clsx('theme-toggle__chevron', open && 'theme-toggle__chevron--open')} aria-hidden />
      </button>
      {menuMounted && (
        <div
          role="listbox"
          aria-label="Tema tampilan"
          data-state={presenceState(menuVisible)}
          style={{ transformOrigin: 'top right' }}
          className="theme-toggle__menu ui-popover motion-reduce:transition-none"
        >
          {modes.map((mode) => {
            const Icon = MODE_ICONS[mode];
            const selected = theme === mode;
            return (
              <button
                key={mode}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => handleSelect(mode)}
                className={clsx('theme-toggle__option', selected && 'theme-toggle__option--selected')}
              >
                <Icon className="text-current" size={16} strokeWidth={2} aria-hidden />
                <span className="theme-toggle__option-label">{LABELS[mode]}</span>
                {selected && <Check className="theme-toggle__option-check text-current" size={14} strokeWidth={2.5} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
