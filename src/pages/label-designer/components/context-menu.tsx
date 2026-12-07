import React, { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  selectedCount: number;
  hasLockedInSelection: boolean;
  onClose: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onBringFront: () => void;
  onSendBack: () => void;
  onAlignLeft: () => void;
  onAlignRight: () => void;
  onAlignTop: () => void;
  onAlignBottom: () => void;
}

const ITEM_CLASS =
  'flex min-h-8 w-full items-center justify-between gap-6 px-3 py-1.5 text-left font-ui text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400';

const Item: React.FC<{ label: string; shortcut?: string; onClick: () => void; danger?: boolean; disabled?: boolean }> = ({
  label,
  shortcut,
  onClick,
  danger,
  disabled,
}) => (
  <button
    type="button"
    role="menuitem"
    disabled={disabled}
    onClick={onClick}
    className={`${ITEM_CLASS} ${
      disabled
        ? 'cursor-not-allowed bg-transparent text-ink-300'
        : danger
          ? 'text-danger-500 hover:bg-danger-surface'
          : 'text-ink-700 hover:bg-ink-50'
    }`}
  >
    <span className="min-w-0 truncate">{label}</span>
    {shortcut && <span className="shrink-0 font-num text-[10px] text-ink-400">{shortcut}</span>}
  </button>
);

const Separator: React.FC = () => <div role="separator" className="my-1 h-px bg-ink-100" />;

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  selectedCount,
  hasLockedInSelection,
  onClose,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onToggleLock,
  onBringFront,
  onSendBack,
  onAlignLeft,
  onAlignRight,
  onAlignTop,
  onAlignBottom,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
        if (items.length === 0) return;
        e.preventDefault();
        const idx = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.key === 'ArrowDown' ? items[(idx + 1) % items.length] : items[(idx - 1 + items.length) % items.length];
        next?.focus();
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKeyDown);
    const first = ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    first?.focus();
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const margin = 8;
  const menuWidth = 208;
  const estimatedHeight = 452;
  const left = Math.max(margin, Math.min(x, window.innerWidth - menuWidth - margin));
  const top = Math.max(margin, Math.min(y, window.innerHeight - estimatedHeight - margin));

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Menu aksi elemen"
      className="fixed z-100 flex w-52 flex-col rounded-card border border-ink-200 bg-ink-0 py-1 shadow-e2"
      style={{ left, top }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Item label="Salin" shortcut="Ctrl+C" onClick={onCopy} disabled={selectedCount === 0} />
      <Item label="Tempel" shortcut="Ctrl+V" onClick={onPaste} />
      <Item label="Duplikat" shortcut="Ctrl+D" onClick={onDuplicate} disabled={selectedCount === 0} />
      <Separator />
      <Item label={hasLockedInSelection ? 'Buka kunci' : 'Kunci'} onClick={onToggleLock} disabled={selectedCount === 0} />
      <Item label="Bawa ke depan" onClick={onBringFront} disabled={selectedCount === 0} />
      <Item label="Kirim ke belakang" onClick={onSendBack} disabled={selectedCount === 0} />
      <Separator />
      <Item label="Rata kiri" onClick={onAlignLeft} disabled={selectedCount < 2} />
      <Item label="Rata kanan" onClick={onAlignRight} disabled={selectedCount < 2} />
      <Item label="Rata atas" onClick={onAlignTop} disabled={selectedCount < 2} />
      <Item label="Rata bawah" onClick={onAlignBottom} disabled={selectedCount < 2} />
      <Separator />
      <Item label="Hapus" shortcut="Del" onClick={onDelete} danger disabled={selectedCount === 0} />
    </div>
  );
};
