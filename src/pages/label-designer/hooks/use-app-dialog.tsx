import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppDialogModal } from '../components/app-dialog';
import { MOTION_MS, motionExitSequenceMs } from '../ui/motion';

const MODAL_EXIT_MS = motionExitSequenceMs(MOTION_MS.modal);

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export type AlertOptions = {
  title: string;
  message: string;
  closeLabel?: string;
};

type DialogRequest =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'alert'; options: AlertOptions; resolve: () => void };

type AppDialogContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
};

const AppDialogContext = createContext<AppDialogContextValue | null>(null);

export const useAppDialog = (): AppDialogContextValue => {
  const ctx = useContext(AppDialogContext);
  if (!ctx) {
    throw new Error('useAppDialog harus dipakai di dalam AppDialogProvider');
  }
  return ctx;
};

export const AppDialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [active, setActive] = useState<DialogRequest | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const queueRef = useRef<DialogRequest[]>([]);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (active) setModalOpen(true);
  }, [active]);

  useEffect(
    () => () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    },
    []
  );

  const pump = useCallback(() => {
    setActive((current) => {
      if (current) return current;
      const next = queueRef.current.shift();
      return next ?? null;
    });
  }, []);

  const enqueue = useCallback(
    (request: DialogRequest) => {
      queueRef.current.push(request);
      pump();
    },
    [pump]
  );

  const finish = useCallback(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    setActive(null);
    queueMicrotask(() => pump());
  }, [pump]);

  const dismissModal = useCallback(
    (onSettled: () => void) => {
      setModalOpen(false);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(() => {
        exitTimerRef.current = null;
        onSettled();
        finish();
      }, MODAL_EXIT_MS);
    },
    [finish]
  );

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        enqueue({ kind: 'confirm', options, resolve });
      }),
    [enqueue]
  );

  const alert = useCallback(
    (options: AlertOptions) =>
      new Promise<void>((resolve) => {
        enqueue({ kind: 'alert', options, resolve: () => resolve() });
      }),
    [enqueue]
  );

  const value = useMemo(() => ({ confirm, alert }), [confirm, alert]);

  const handleConfirm = (accepted: boolean) => {
    if (!active || active.kind !== 'confirm') return;
    const request = active;
    dismissModal(() => request.resolve(accepted));
  };

  const handleAlertClose = () => {
    if (!active || active.kind !== 'alert') return;
    const request = active;
    dismissModal(() => request.resolve());
  };

  return (
    <AppDialogContext.Provider value={value}>
      {children}
      {active && (
        <AppDialogModal
          open={modalOpen}
          kind={active.kind}
          title={active.options.title}
          message={active.options.message}
          confirmLabel={active.kind === 'confirm' ? active.options.confirmLabel : active.options.closeLabel}
          cancelLabel={active.kind === 'confirm' ? active.options.cancelLabel : undefined}
          danger={active.kind === 'confirm' ? active.options.danger : false}
          onConfirm={() => (active.kind === 'confirm' ? handleConfirm(true) : handleAlertClose())}
          onCancel={() => (active.kind === 'confirm' ? handleConfirm(false) : handleAlertClose())}
        />
      )}
    </AppDialogContext.Provider>
  );
};
