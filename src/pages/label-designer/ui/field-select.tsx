import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FieldShell, type FieldSize } from './field';
import { MOTION_MS } from './motion';
import { presenceState, usePresence } from './use-presence';

export type SelectOption = { value: string | number; label: string };

export type FieldSelectProps = {
  inlineLabel?: string;
  label?: string;
  hint?: string;
  size?: FieldSize;
  /** Class untuk pembungkus luar (label + kotak). Pakai ini untuk lebar/`flex-1`. */
  className?: string;
  /** Class tambahan untuk kotak berbingkai saja. */
  fieldClassName?: string;
  value: string | number;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  'aria-label'?: string;
  title?: string;
  disabled?: boolean;
};

const MENU_GAP = 6;
const MENU_MIN_WIDTH = 160;
const MENU_MIN_HEIGHT = 120;
const MENU_MAX_HEIGHT = 320;
const MENU_ROW_HEIGHT = 36;
const VIEWPORT_MARGIN = 8;

type MenuPosition = {
  left: number;
  width: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
  top?: number;
  bottom?: number;
};

const ITEM_CLASS = 'flex w-full items-center gap-2 px-3 py-2 text-left font-ui text-[12px] outline-none transition-colors';

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Enter', ' '];

export const FieldSelect: React.FC<FieldSelectProps> = ({
  inlineLabel,
  label,
  hint,
  size = 'sm',
  className,
  fieldClassName,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  title,
  'aria-label': ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const { mounted: menuMounted, visible: menuVisible } = usePresence(open, MOTION_MS.popover);
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedIndex = useMemo(() => options.findIndex((opt) => String(opt.value) === String(value)), [options, value]);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const accessibleName = ariaLabel ?? label ?? inlineLabel;

  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.max(rect.width, MENU_MIN_WIDTH);
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
    const left = Math.min(Math.max(VIEWPORT_MARGIN, rect.left), maxLeft);
    const spaceBelow = window.innerHeight - rect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - VIEWPORT_MARGIN;
    const desiredHeight = Math.min(MENU_MAX_HEIGHT, Math.max(MENU_MIN_HEIGHT, options.length * MENU_ROW_HEIGHT + 12));
    const flip = spaceBelow < desiredHeight && spaceAbove >= spaceBelow;
    const sideSpace = flip ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(80, Math.min(MENU_MAX_HEIGHT, desiredHeight, sideSpace));

    setPosition(
      flip
        ? { left, width, maxHeight, placement: 'top', bottom: window.innerHeight - rect.top + MENU_GAP }
        : { left, width, maxHeight, placement: 'bottom', top: rect.bottom + MENU_GAP }
    );
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition, options.length]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onResize = () => updatePosition();
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onEscape);
    };
  }, [open, updatePosition]);

  const openMenu = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const commit = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(String(option.value));
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!open) {
      if (!NAV_KEYS.includes(e.key)) return;
      e.preventDefault();
      openMenu();
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((index) => Math.min(options.length - 1, index + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((index) => Math.max(0, index - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(Math.max(0, options.length - 1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        commit(activeIndex);
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div className={clsx('flex min-w-0 flex-col gap-1.5', className)}>
      {label && <span className="font-ui text-[11px] font-bold leading-none text-ink-700">{label}</span>}
      <FieldShell inlineLabel={inlineLabel} size={size} className={fieldClassName}>
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          role="combobox"
          aria-label={accessibleName}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          title={title}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left outline-none disabled:cursor-not-allowed"
        >
          <span
            className={clsx(
              'min-w-0 flex-1 truncate font-num text-[11px] leading-none',
              selectedOption ? 'text-ink-800' : 'text-ink-400',
              disabled && 'text-ink-400'
            )}
          >
            {selectedOption?.label ?? placeholder ?? ''}
          </span>
          <ChevronDown
            size={11}
            strokeWidth={2}
            aria-hidden="true"
            className={clsx('shrink-0 text-ink-400 transition-transform', open && 'rotate-180')}
          />
        </button>
      </FieldShell>
      {hint && <span className="font-ui text-[10px] leading-snug text-ink-400">{hint}</span>}

      {menuMounted &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={accessibleName}
            data-state={presenceState(menuVisible)}
            data-placement={position.placement}
            style={{
              left: position.left,
              top: position.top,
              bottom: position.bottom,
              width: position.width,
              maxHeight: position.maxHeight,
              zIndex: 10001,
            }}
            className="ui-popover ui-popover-layer scroll-thin fixed overflow-y-auto rounded-card border border-ink-200 bg-ink-0 py-1 shadow-e2 motion-reduce:transition-none"
          >
            {options.length === 0 && <p className="px-3 py-2 font-ui text-[11px] text-ink-400">Tidak ada pilihan.</p>}
            {options.map((opt, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={`${opt.value}`}
                  id={optionId(index)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => commit(index)}
                  onPointerEnter={() => setActiveIndex(index)}
                  className={clsx(
                    ITEM_CLASS,
                    'cursor-pointer',
                    index === activeIndex ? 'bg-ink-50' : 'bg-transparent',
                    isSelected ? 'font-semibold text-ink-800' : 'text-ink-700'
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                  {isSelected && <Check size={12} strokeWidth={2.5} aria-hidden="true" className="shrink-0 text-brand-600" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
