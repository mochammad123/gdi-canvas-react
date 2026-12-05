import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { Button, FieldSelect, IconButton, ModalShell, Tag, type SelectOption } from '../ui';

type GdiPreviewModalProps = {
  open: boolean;
  pages: string[];
  loading: boolean;
  error: string | null;
  printers: string[];
  defaultPrinter: string;
  printersLoading: boolean;
  selectedPrinter: string;
  onChangePrinter: (printerName: string) => void;
  printing: boolean;
  onTestPrint: () => void;
  onClose: () => void;
};

export const GdiPreviewModal: React.FC<GdiPreviewModalProps> = ({
  open,
  pages,
  loading,
  error,
  printers,
  defaultPrinter,
  printersLoading,
  selectedPrinter,
  onChangePrinter,
  printing,
  onTestPrint,
  onClose,
}) => {
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    if (open) setPageIndex(0);
  }, [open, pages]);

  const pageCount = Math.max(1, pages.length);
  const currentSrc = pages[pageIndex] ?? '';
  const multiPage = pages.length > 1;

  const printerOptions: SelectOption[] = useMemo(
    () =>
      printers.map((printer) => ({
        value: printer,
        label: printer === defaultPrinter ? `${printer} (Default)` : printer,
      })),
    [defaultPrinter, printers]
  );

  const canPrint = !loading && !error && pages.length > 0 && !!selectedPrinter && !printing;

  return (
    <ModalShell
      open={open}
      onDismiss={printing ? () => {} : onClose}
      labelledBy="gdi-preview-title"
      describedBy="gdi-preview-desc"
      panelClassName="flex max-h-[min(95vh,920px)] w-full max-w-[min(96vw,900px)] flex-col overflow-hidden p-0"
    >
      <header className="relative z-10 shrink-0 border-b border-ink-200 bg-ink-0 px-5 py-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="gdi-preview-title" className="font-ui text-[15px] font-bold text-ink-900">
              Preview GDI
            </h2>
            <p id="gdi-preview-desc" className="mt-1 font-ui text-[12px] text-ink-500">
              Render engine Windows (sama dengan cetak fisik). Data contoh dari generator dummy.
            </p>
          </div>
          <FieldSelect
            size="md"
            className="w-full min-w-0 sm:w-[min(28rem,100%)]"
            inlineLabel="PRINTER"
            value={selectedPrinter}
            onChange={onChangePrinter}
            options={printerOptions}
            placeholder={printersLoading ? 'Memuat…' : 'Pilih printer'}
            disabled={printersLoading || printing || printers.length === 0}
            aria-label="Pilih printer untuk cetak tes"
            title="Printer tujuan cetak tes"
          />
        </div>
      </header>

      <div className="scroll-thin flex min-h-[280px] flex-1 flex-col items-center gap-3 overflow-auto bg-ink-50/80 p-6">
        {loading && <p className="font-ui text-sm text-ink-600">Merender preview lewat Print Tray…</p>}
        {error && !loading && (
          <p className="max-w-lg rounded-control border border-danger-200 bg-danger-50 px-3 py-2 text-center font-ui text-sm text-danger-700">
            {error}
          </p>
        )}
        {!loading && !error && currentSrc && (
          <>
            <img
              src={currentSrc}
              alt={`Halaman preview GDI ${pageIndex + 1}`}
              className="h-auto w-auto max-h-[min(60vh,100%)] max-w-full border border-ink-200 bg-ink-0 object-contain shadow-panel"
            />
            {multiPage && (
              <div className="flex items-center gap-2">
                <IconButton size="sm" label="Halaman sebelumnya" disabled={pageIndex <= 0} onClick={() => setPageIndex((i) => Math.max(0, i - 1))}>
                  <ChevronLeft size={16} />
                </IconButton>
                <Tag tone="neutral" size="sm">
                  {pageIndex + 1} / {pageCount}
                </Tag>
                <IconButton
                  size="sm"
                  label="Halaman berikutnya"
                  disabled={pageIndex >= pages.length - 1}
                  onClick={() => setPageIndex((i) => Math.min(pages.length - 1, i + 1))}
                >
                  <ChevronRight size={16} />
                </IconButton>
              </div>
            )}
          </>
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-ink-200 bg-ink-0 px-5 py-3">
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="primary" disabled={!canPrint} onClick={onTestPrint} title="Cetak dokumen dummy ke printer terpilih">
            <span className="inline-flex items-center gap-1.5">
              <Printer size={14} aria-hidden />
              {printing ? 'Mencetak…' : 'Cetak tes'}
            </span>
          </Button>
          <Button variant="outline" onClick={onClose} disabled={printing}>
            Tutup
          </Button>
        </div>
      </footer>
    </ModalShell>
  );
};
