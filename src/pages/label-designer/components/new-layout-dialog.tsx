import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_PAPER_SIZE_ID, PAPER_SIZE_OPTIONS } from '../constants';
import { nextDefaultLayoutName } from '../utils/layout-library';
import { SavedLayout } from '../types';
import { Button, Field, ModalShell } from '../ui';

export type NewLayoutDialogProps = {
  open: boolean;
  layouts: SavedLayout[];
  onClose: () => void;
  onCreate: (paperId: string, name: string) => void;
};

export const NewLayoutDialog: React.FC<NewLayoutDialogProps> = ({ open, layouts, onClose, onCreate }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [paperId, setPaperId] = useState(DEFAULT_PAPER_SIZE_ID);
  const [name, setName] = useState('');

  useEffect(() => {
    if (!open) return;
    setPaperId(DEFAULT_PAPER_SIZE_ID);
    setName(nextDefaultLayoutName(layouts));
  }, [open, layouts]);

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement as HTMLElement;
    primaryRef.current?.querySelector<HTMLElement>('input')?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      lastFocusedRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleCreate = () => {
    onCreate(paperId, name.trim() || nextDefaultLayoutName(layouts));
    onClose();
  };

  return (
    <ModalShell open={open} onDismiss={onClose} panelRef={dialogRef} panelClassName="max-w-md p-5" labelledBy="new-layout-title">
      <h2 id="new-layout-title" className="font-ui text-[15px] font-semibold text-ink-800">
        Layout baru
      </h2>
      <p className="mt-1 font-ui text-[12px] text-ink-500">Layout saat ini tetap tersimpan di daftar.</p>

      <div ref={primaryRef} className="mt-4 flex flex-col gap-3">
        <Field label="Nama layout" value={name} onChange={(e) => setName(e.target.value)} placeholder="Layout baru" />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-ui text-[11px] font-bold uppercase tracking-wide text-ink-400">Ukuran kertas</legend>
          {PAPER_SIZE_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              className="flex cursor-pointer items-center gap-2 rounded-control border border-ink-200 px-3 py-2 font-ui text-[12px] hover:border-ink-300 has-checked:border-brand-400 has-checked:bg-brand-50"
            >
              <input
                type="radio"
                name="new-layout-paper"
                value={opt.id}
                checked={paperId === opt.id}
                onChange={() => setPaperId(opt.id)}
                className="accent-brand-600"
              />
              <span className="text-ink-800">{opt.label}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button variant="primary" onClick={handleCreate}>
          Buat
        </Button>
      </div>
    </ModalShell>
  );
};
