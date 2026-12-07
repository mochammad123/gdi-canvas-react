import React, { useEffect, useRef, useState } from 'react';
import { LabelTemplate } from '../types';
import { slugifyTemplateFilename } from '../utils/io';
import { Button, Field, ModalShell } from '../ui';

export type ExportJsonDialogProps = {
  open: boolean;
  template: LabelTemplate;
  onClose: () => void;
  onExport: (documentName: string, fileBaseName: string) => void;
};

export const ExportJsonDialog: React.FC<ExportJsonDialogProps> = ({ open, template, onClose, onExport }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLDivElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [documentName, setDocumentName] = useState(template.name);
  const [fileBaseName, setFileBaseName] = useState(() => slugifyTemplateFilename(template.name));
  const [fileTouched, setFileTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDocumentName(template.name);
    setFileBaseName(slugifyTemplateFilename(template.name));
    setFileTouched(false);
  }, [open, template.name]);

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

  const handleDocumentNameChange = (value: string) => {
    setDocumentName(value);
    if (!fileTouched) {
      setFileBaseName(slugifyTemplateFilename(value));
    }
  };

  const handleExport = () => {
    const doc = documentName.trim() || template.name;
    const file = slugifyTemplateFilename(fileBaseName.trim() || doc);
    onExport(doc, file);
  };

  return (
    <ModalShell
      open={open}
      onDismiss={onClose}
      panelRef={dialogRef}
      panelClassName="max-w-md p-5"
      labelledBy="export-json-title"
      describedBy="export-json-desc"
    >
      <h2 id="export-json-title" className="font-ui text-[15px] font-bold text-ink-900">
        Export JSON
      </h2>
      <p id="export-json-desc" className="mt-2 font-ui text-[13px] leading-relaxed text-ink-600">
        Atur nama dokumen di layout dan nama file unduhan.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <Field label="Nama dokumen" value={documentName} onChange={(e) => handleDocumentNameChange(e.target.value)} aria-label="Nama dokumen" />
        <Field
          label="Nama file"
          suffix=".json"
          value={fileBaseName}
          onChange={(e) => {
            setFileTouched(true);
            setFileBaseName(e.target.value);
          }}
          aria-label="Nama file tanpa ekstensi"
        />
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Batal
        </Button>
        <div ref={primaryRef}>
          <Button variant="primary" onClick={handleExport}>
            Export
          </Button>
        </div>
      </div>
    </ModalShell>
  );
};
