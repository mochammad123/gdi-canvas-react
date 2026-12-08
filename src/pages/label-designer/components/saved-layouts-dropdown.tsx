import clsx from 'clsx';
import { ChevronDown, Trash2, Upload } from 'lucide-react';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SavedLayout } from '../types';
import { FieldShell } from '../ui/field';
import { IconButton, MOTION_MS, presenceState, usePresence } from '../ui';

const MENU_GAP = 6;
const MENU_MIN_WIDTH = 240;
const MENU_MAX_HEIGHT = 320;
const VIEWPORT_MARGIN = 8;

type MenuPosition = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
};

const formatUpdatedAt = (iso: string): string => {
  try {
    const d = new Date(iso);
    return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

export type SavedLayoutsDropdownProps = {
  className?: string;
  layouts: SavedLayout[];
  activeLayoutId: string;
  onOpenLayout: (id: string) => void;
  onDeleteLayout: (id: string) => void;
  onImportClick: () => void;
};

export const SavedLayoutsDropdown: React.FC<SavedLayoutsDropdownProps> = ({
  className,
  layouts,
  activeLayoutId,
  onOpenLayout,
  onDeleteLayout,
  onImportClick,
}) => {
  const [open, setOpen] = useState(false);
  const { mounted: menuMounted, visible: menuVisible } = usePresence(open, MOTION_MS.popover);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const active = layouts.find((l) => l.id === activeLayoutId);
  const placeholder = layouts.length === 0 ? 'Belum ada' : (active?.template.name ?? `${layouts.length} layout`);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.max(rect.width, MENU_MIN_WIDTH);
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
    const left = Math.min(Math.max(VIEWPORT_MARGIN, rect.left), maxLeft);
    const spaceBelow = window.innerHeight - rect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - VIEWPORT_MARGIN;
    const flip = spaceBelow < 120 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(MENU_MAX_HEIGHT, flip ? spaceAbove : spaceBelow);

    setPosition(
      flip ? { left, width, maxHeight, bottom: window.innerHeight - rect.top + MENU_GAP } : { left, width, maxHeight, top: rect.bottom + MENU_GAP }
    );
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition, layouts.length, activeLayoutId]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const canDelete = layouts.length > 1;

  return (
    <div className={clsx('flex min-w-0 flex-col gap-1.5', className)}>
      <FieldShell inlineLabel="SAVED" size="md" className="w-full">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label="Layout tersimpan"
          title="Buka layout tersimpan dari perpustakaan"
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left outline-none"
        >
          <span className="min-w-0 flex-1 truncate font-ui text-[11px] leading-none text-ink-700">{placeholder}</span>
          <ChevronDown size={11} strokeWidth={2} aria-hidden className={clsx('shrink-0 text-ink-400 transition-transform', open && 'rotate-180')} />
        </button>
      </FieldShell>

      {menuMounted &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label="Daftar layout tersimpan"
            data-state={presenceState(menuVisible)}
            style={{
              left: position.left,
              top: position.top,
              bottom: position.bottom,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className="ui-popover scroll-thin fixed z-70 overflow-y-auto rounded-card border border-ink-200 bg-ink-0 py-1 shadow-e2 motion-reduce:transition-none"
          >
            {layouts.length === 0 ? (
              <p className="px-3 py-2 font-ui text-[11px] text-ink-400">Belum ada layout tersimpan.</p>
            ) : (
              layouts.map((layout) => {
                const isActive = layout.id === activeLayoutId;
                return (
                  <div
                    key={layout.id}
                    className={clsx('flex items-center gap-0.5 px-1 py-0.5', isActive ? 'bg-brand-50' : 'hover:bg-ink-50')}
                    role="presentation"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 rounded-control px-2 py-1.5 text-left font-ui text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                      onClick={() => {
                        onOpenLayout(layout.id);
                        setOpen(false);
                      }}
                    >
                      <span className={clsx('min-w-0 truncate', isActive ? 'font-semibold text-brand-900' : 'text-ink-700')}>
                        {layout.template.name}
                      </span>
                      <span className="flex gap-2 font-num text-[10px] text-ink-400">
                        <span>
                          {layout.template.width_mm}×{layout.template.height_mm} mm
                        </span>
                        <span>{formatUpdatedAt(layout.updatedAt)}</span>
                      </span>
                    </button>
                    {canDelete && (
                      <IconButton
                        size="xs"
                        label={`Hapus layout ${layout.template.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteLayout(layout.id);
                        }}
                      >
                        <Trash2 size={12} className="text-danger-500" />
                      </IconButton>
                    )}
                  </div>
                );
              })
            )}
            <div className="my-1 h-px bg-ink-100" role="separator" />
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left font-ui text-[12px] text-ink-700 outline-none hover:bg-ink-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400"
              onClick={() => {
                onImportClick();
                setOpen(false);
              }}
            >
              <Upload size={13} className="shrink-0 text-ink-500" />
              Impor JSON ke daftar
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};
