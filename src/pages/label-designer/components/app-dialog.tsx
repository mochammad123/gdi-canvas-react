import React, { useEffect, useRef } from 'react';
import { Button, ModalShell } from '../ui';

export type AppDialogModalProps = {
  open: boolean;
  kind: 'confirm' | 'alert';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export const AppDialogModal: React.FC<AppDialogModalProps> = ({
  open,
  kind,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Batal',
  danger,
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement as HTMLElement;
    primaryRef.current?.querySelector<HTMLElement>('button')?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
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
  }, [open, onCancel]);

  const primaryText = confirmLabel ?? (kind === 'alert' ? 'Tutup' : danger ? 'Hapus' : 'Lanjutkan');

  return (
    <ModalShell
      open={open}
      onDismiss={onCancel}
      panelRef={dialogRef}
      panelClassName="max-w-md p-5"
      labelledBy="app-dialog-title"
      describedBy="app-dialog-desc"
    >
      <h2 id="app-dialog-title" className="font-ui text-[15px] font-bold text-ink-900">
        {title}
      </h2>
      <p id="app-dialog-desc" className="mt-2 font-ui text-[13px] leading-relaxed text-ink-600">
        {message}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        {kind === 'confirm' && (
          <Button variant="outline" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <div ref={primaryRef}>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {primaryText}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
};
