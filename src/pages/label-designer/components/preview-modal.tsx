import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LabelElement, LabelTemplate, PrintRegion, TokenData } from '../types';
import {
  buildBandPaginationLayout,
  buildFlowSegments,
  buildPaginationLayout,
  estimateTableSliceEndY,
  FORMULIR_SAMPLE_DOC,
  formatMergeTokens,
  getElementBoundsMm,
  paginationActive,
  planPagesForDocument,
  repeatTableHeaderOnPage,
  resolvePaginationFlowTarget,
  resolvePrintRegions,
  resolvePrintRegionsForFlow,
} from '../utils';
import type { PageTokenContext } from '../utils';
import { ChevronLeft, ChevronRight, Printer, X } from 'lucide-react';
import { Button, IconButton, ModalShell, Tag } from '../ui';
import { BarcodeVisual } from './barcode-visual';
import { CellShapeMark, cellShapeSize } from './cell-shape';

interface PreviewModalProps {
  open: boolean;
  template: LabelTemplate;
  onClose: () => void;
}

const PRINT_MOUNT_ID = 'preview-print-mount';

const getPrintMount = (): HTMLElement => {
  const existing = document.getElementById(PRINT_MOUNT_ID);
  if (existing) return existing;
  const mount = document.createElement('div');
  mount.id = PRINT_MOUNT_ID;
  mount.setAttribute('aria-hidden', 'true');
  document.body.appendChild(mount);
  return mount;
};

type BandFlowPreviewProps = {
  flowTarget: NonNullable<ReturnType<typeof resolvePaginationFlowTarget>>;
  doc: TokenData;
  segments: ReturnType<typeof buildFlowSegments>;
  startY: number;
  repeatTableHeader: boolean;
  pageSuffix: string;
  renderSingleItem: (
    el: LabelElement,
    yMm: number,
    data?: TokenData,
    keySuffix?: string,
    tableRows?: TokenData[],
    showTableHeader?: boolean
  ) => React.ReactNode;
};

const BandFlowPagePreview: React.FC<BandFlowPreviewProps> = ({
  flowTarget,
  doc,
  segments,
  startY,
  repeatTableHeader,
  pageSuffix,
  renderSingleItem,
}) => {
  const band = flowTarget.anchor;
  const table = flowTarget.detailTable;
  const bandKey = band.dataKey ?? 'items';
  const detailKey = table.dataKey ?? 'data';
  const items = (doc[bandKey] as TokenData[]) ?? [];
  const nodes: React.ReactNode[] = [];
  let curY = startY;

  if (segments[0]?.kind === 'tableRow' && repeatTableHeader) {
    nodes.push(renderSingleItem(table, curY, undefined, `${pageSuffix}_chdr`, [], true));
    const hdrH = table.fullBorder ? (table.rowHeight ?? 5.5) : (table.rowHeight ?? 5.5) + 1;
    curY += hdrH;
  }

  segments.forEach((seg, idx) => {
    const item = items[seg.itemIndex];
    if (!item) return;
    if (seg.kind === 'itemHeader') {
      flowTarget.bandHeaderChildren.forEach((ch) => {
        nodes.push(renderSingleItem(ch, curY + (ch.y - band.y), item, `${pageSuffix}_ih${idx}_${ch.id}`));
      });
      curY += seg.heightMm;
    } else if (seg.kind === 'tableHeader') {
      nodes.push(renderSingleItem(table, curY, undefined, `${pageSuffix}_th${idx}`, [], true));
      curY += seg.heightMm;
    } else if (seg.kind === 'itemGap') {
      curY += seg.heightMm;
    } else if (seg.kind === 'tableRow') {
      const rows = (item[detailKey] as TokenData[]) ?? [];
      const row = rows[seg.rowIndex];
      if (row) {
        nodes.push(renderSingleItem(table, curY, undefined, `${pageSuffix}_tr${idx}`, [row], false));
        curY += seg.heightMm;
      }
    }
  });

  return <>{nodes}</>;
};

/** Preview 1:1 memakai unit CSS mm (mendekati ukuran cetak aktual di layar). */
export const PreviewModal: React.FC<PreviewModalProps> = ({ open, template, onClose }) => {
  const closeBtnRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetHomeRef = useRef<{ parent: ParentNode; next: ChildNode | null } | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [pageIndex, setPageIndex] = useState(0);

  const paginatedPreview = paginationActive(template);
  const flowTarget = useMemo(() => resolvePaginationFlowTarget(template), [template]);

  const previewDoc = useMemo((): TokenData => {
    if (flowTarget?.kind === 'band') return FORMULIR_SAMPLE_DOC;
    const table = flowTarget?.detailTable;
    if (!table) return {};
    const keys = table.columns?.map((c) => c.key) ?? ['col'];
    const rows = Array.from({ length: 40 }, (_, i) => Object.fromEntries(keys.map((k) => [k, `${k} baris ${i + 1}`])));
    const dataKey = table.dataKey ?? 'data';
    return { [dataKey]: rows };
  }, [flowTarget]);

  const pagePlans = useMemo(
    () => (paginatedPreview && flowTarget ? planPagesForDocument(template, previewDoc, repeatTableHeaderOnPage(template)) : []),
    [paginatedPreview, flowTarget, previewDoc, template]
  );

  const printRegions = useMemo(() => {
    if (!flowTarget) return {};
    if (flowTarget.kind === 'band') return resolvePrintRegionsForFlow(template, flowTarget);
    return resolvePrintRegions(template, flowTarget.anchor);
  }, [flowTarget, template]);

  const paginationLayout = useMemo(() => {
    if (!flowTarget) return null;
    if (flowTarget.kind === 'band') {
      return buildBandPaginationLayout(template, flowTarget, printRegions);
    }
    return buildPaginationLayout(template, flowTarget.anchor, printRegions);
  }, [flowTarget, printRegions, template]);

  const pageTokenCtx: PageTokenContext = useMemo(() => {
    if (paginatedPreview && pagePlans[pageIndex]) {
      const p = pagePlans[pageIndex];
      return { page: p.pageIndex + 1, pageCount: Math.max(1, p.pageCount) };
    }
    return { page: 1, pageCount: 1 };
  }, [paginatedPreview, pageIndex, pagePlans]);

  const flowSegments = useMemo(() => {
    if (!flowTarget || flowTarget.kind !== 'band') return [];
    return buildFlowSegments(flowTarget, previewDoc, (table, _row) => table.rowHeight ?? 5.5);
  }, [flowTarget, previewDoc]);

  const currentPageMetrics = useMemo(() => {
    if (!flowTarget || !pagePlans[pageIndex]) return null;
    const plan = pagePlans[pageIndex];
    const table = flowTarget.detailTable;
    const tableStartY = plan.tableStartY;
    if (plan.flowBandMode) {
      const segSlice = flowSegments.slice(plan.flowSegmentStart ?? 0, plan.flowSegmentEnd ?? 0);
      const tableEndY =
        tableStartY +
        segSlice.reduce((sum, s) => sum + s.heightMm, 0) +
        (segSlice[0]?.kind === 'tableRow' && repeatTableHeaderOnPage(template) ? (table.rowHeight ?? 5.5) + (table.fullBorder ? 0 : 1) : 0);
      return { plan, slice: [] as TokenData[], showHdr: false, tableStartY, tableEndY, segSlice };
    }
    const dataKey = table.dataKey ?? 'data';
    const rows = (previewDoc[dataKey] as TokenData[]) ?? [];
    const slice = rows.slice(plan.tableRowStart, plan.tableRowEnd);
    const showHdr = table.showHeader !== false && (repeatTableHeaderOnPage(template) || plan.pageIndex === 0);
    const tableEndY = estimateTableSliceEndY(table, slice, tableStartY, showHdr);
    return { plan, slice, showHdr, tableStartY, tableEndY, segSlice: [] as typeof flowSegments };
  }, [flowSegments, flowTarget, pageIndex, pagePlans, previewDoc, template]);

  useEffect(() => {
    if (open) setPageIndex(0);
  }, [open, template.name]);

  const restorePrintSheet = useCallback(() => {
    const sheet = sheetRef.current;
    const home = sheetHomeRef.current;
    if (!sheet || !home?.parent || sheet.parentNode === home.parent) return;
    home.parent.insertBefore(sheet, home.next);
    sheetHomeRef.current = null;
  }, []);

  const mountPrintSheet = useCallback(() => {
    const sheet = sheetRef.current;
    if (!sheet || sheetHomeRef.current) return;
    sheetHomeRef.current = { parent: sheet.parentNode!, next: sheet.nextSibling };
    getPrintMount().appendChild(sheet);
  }, []);

  const handlePrint = useCallback(() => {
    mountPrintSheet();
    window.print();
  }, [mountPrintSheet]);

  useEffect(() => {
    if (!open) {
      restorePrintSheet();
      return;
    }
    const onBeforePrint = () => mountPrintSheet();
    const onAfterPrint = () => restorePrintSheet();
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
      restorePrintSheet();
    };
  }, [open, mountPrintSheet, restorePrintSheet]);

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement as HTMLElement;
    closeBtnRef.current?.querySelector<HTMLElement>('button')?.focus();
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

  const loopBand = template.elements.find((el) => el.type === 'band');
  const sampleItems: TokenData[] = [
    { kain: 'Cotton Combed 30s Cocomelon', qty: '5', harga: 'Rp 2.500.000' },
    { kain: 'Cotton Fleece CocoManggo', qty: '6', harga: 'Rp 3.100.000' },
    { kain: 'Baby Terry Jet Black', qty: '3', harga: 'Rp 1.550.000' },
  ];
  const bHeight = loopBand?.height || 8.0;
  const isChildOfBand = new Set<string>();
  const bandChildren: LabelElement[] = [];

  if (loopBand) {
    template.elements.forEach((el) => {
      if (el.id !== loopBand.id && el.type !== 'band') {
        if (el.bandId === loopBand.id || (el.y >= loopBand.y && el.y < loopBand.y + bHeight)) {
          isChildOfBand.add(el.id);
          bandChildren.push(el);
        }
      }
    });
  }

  const bandShiftY = loopBand ? (sampleItems.length - 1) * bHeight : 0;
  const contentBottomMm = template.elements.reduce((max, el) => Math.max(max, getElementBoundsMm(el).bottom), 0);
  const baseHeightMm = template.auto_height ? Math.max(template.height_mm, Math.ceil((contentBottomMm + 2) * 2) / 2) : template.height_mm;
  const effectiveHeightMm = baseHeightMm + bandShiftY;
  const previewHeightMm = paginatedPreview ? template.height_mm : effectiveHeightMm;
  const previewHeightRounded = Math.round(previewHeightMm * 10) / 10;
  const multiPage = paginatedPreview && pagePlans.length > 1;
  const pageCount = Math.max(1, pagePlans.length);

  const renderSingleItem = (el: LabelElement, yMm: number, data?: TokenData, keySuffix = '', tableRows?: TokenData[], showTableHeader = true) => {
    if (el.type === 'text') {
      const displayText = formatMergeTokens(el.text || '', data, pageTokenCtx);
      return (
        <div
          key={`${el.id}${keySuffix}`}
          style={{
            position: 'absolute',
            left: `${el.x}mm`,
            top: `${yMm}mm`,
            width: el.width ? `${el.width}mm` : undefined,
            height: el.height ? `${el.height}mm` : undefined,
            fontSize: `${el.fontSize || 10}px`,
            fontWeight: el.bold ? 700 : 400,
            fontFamily: el.fontFamily ? `${el.fontFamily}, sans-serif` : 'Tahoma, sans-serif',
            textAlign: el.align || 'left',
            lineHeight: 1.1,
            whiteSpace: el.width ? 'normal' : 'nowrap',
            overflow: 'hidden',
          }}
        >
          {displayText}
        </div>
      );
    }

    if (el.type === 'barcode') {
      const wMm = el.width || 34;
      const hMm = el.height || 7.5;
      const codeText = formatMergeTokens(el.text || '', data, pageTokenCtx);
      return (
        <div key={`${el.id}${keySuffix}`} style={{ position: 'absolute', left: `${el.x}mm`, top: `${yMm}mm` }}>
          <BarcodeVisual widthPx={wMm * 3.78} heightPx={hMm * 3.78} text={codeText} />
        </div>
      );
    }

    if (el.type === 'line') {
      return (
        <div
          key={`${el.id}${keySuffix}`}
          style={{
            position: 'absolute',
            left: `${el.x}mm`,
            top: `${yMm}mm`,
            width: `${el.width || template.width_mm - 4}mm`,
            borderTop: el.dashed ? '1.5px dashed #000' : '1.5px solid #000',
          }}
        />
      );
    }

    if (el.type === 'shape') {
      return (
        <div
          key={`${el.id}${keySuffix}`}
          style={{
            position: 'absolute',
            left: `${el.x}mm`,
            top: `${yMm}mm`,
            width: `${el.width || 20}mm`,
            height: `${el.height || 20}mm`,
            borderRadius: el.shape === 'circle' ? '50%' : 0,
            border: el.dashed ? '1.5px dashed #000' : '1.5px solid #000',
          }}
        />
      );
    }

    if (el.type === 'image') {
      const src = formatMergeTokens(el.src || el.text || '', data, pageTokenCtx);
      return (
        <div
          key={`${el.id}${keySuffix}`}
          style={{
            position: 'absolute',
            left: `${el.x}mm`,
            top: `${yMm}mm`,
            width: `${el.width || 15}mm`,
            height: `${el.height || 15}mm`,
            overflow: 'hidden',
          }}
        >
          {src && !src.startsWith('{{') ? (
            <img src={src} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full items-center justify-center border border-dashed border-ink-300 font-num text-[8px] text-ink-400">
              {src || 'Image'}
            </div>
          )}
        </div>
      );
    }

    if (el.type === 'table') {
      const rowsForTable = tableRows ?? sampleItems;
      const columns = el.columns || [];
      const fullBorder = Boolean(el.fullBorder);
      const colTotal = columns.reduce((sum, col) => sum + (Number(col.width) || 0), 0);
      const colWidthPct = (w?: number) => (colTotal > 0 ? `${((Number(w) || 0) / colTotal) * 100}%` : `${100 / Math.max(1, columns.length)}%`);
      const colWidthMm = (w?: number) => (colTotal > 0 ? ((Number(w) || 0) / colTotal) * (el.width || 74) : 20);
      return (
        <div
          key={`${el.id}${keySuffix}`}
          style={{
            position: 'absolute',
            left: `${el.x}mm`,
            top: `${yMm}mm`,
            width: `${el.width || 74}mm`,
            fontFamily: el.fontFamily ? `${el.fontFamily}, sans-serif` : 'Tahoma, sans-serif',
            fontSize: `${el.fontSize || 9}px`,
          }}
        >
          <table className="w-full table-fixed border-collapse">
            {showTableHeader && el.showHeader !== false && (
              <thead>
                <tr style={{ fontWeight: 700 }}>
                  {columns.map((col, idx) => (
                    <th
                      key={idx}
                      style={{
                        width: colWidthPct(col.width),
                        textAlign: col.headerAlign || el.headerAlign || col.align || 'left',
                        verticalAlign: col.headerValign || 'middle',
                        padding: `${(el.cellPadding ?? 1.0) * 0.3}mm ${el.cellPadding ?? 1.0}mm`,
                      }}
                      className={fullBorder ? 'border border-black' : 'border-b-2 border-black'}
                    >
                      {col.title}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {rowsForTable.map((item, rowIdx) => (
                <tr key={rowIdx} style={el.autoRowHeight ? { minHeight: `${el.rowHeight || 5.5}mm` } : { height: `${el.rowHeight || 5.5}mm` }}>
                  {columns.map((col, idx) => (
                    <td
                      key={idx}
                      style={{
                        width: colWidthPct(col.width),
                        textAlign: col.align || 'left',
                        verticalAlign: col.valign || 'middle',
                        padding: `${(el.cellPadding ?? 1.0) * 0.3}mm ${el.cellPadding ?? 1.0}mm`,
                      }}
                      className={`${el.autoRowHeight ? 'break-words whitespace-normal' : 'truncate'} ${
                        fullBorder ? 'border border-black' : rowIdx < rowsForTable.length - 1 ? 'border-b border-dashed border-ink-200' : ''
                      }`}
                    >
                      {col.cellShape ? (
                        <CellShapeMark
                          shape={col.cellShape}
                          {...cellShapeSize(col, colWidthMm(col.width), el.rowHeight || 5.5, el.cellPadding ?? 1.0)}
                          pxPerMm={3.78}
                          align={col.align}
                          valign={col.valign}
                        />
                      ) : (
                        String(item[col.key] ?? '')
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return null;
  };

  return (
    <ModalShell
      open={open}
      onDismiss={onClose}
      panelRef={dialogRef}
      labelledBy="preview-modal-title"
      describedBy="preview-modal-desc"
      backdropClassName="p-4 sm:p-6"
      panelClassName="preview-print-modal flex max-h-[min(95vh,920px)] w-full max-w-[min(96vw,1100px)] flex-col overflow-hidden p-0 print:max-h-none print:max-w-none print:overflow-visible print:border-0 print:shadow-none"
    >
      <header className="shrink-0 border-b border-ink-200 bg-ink-0 px-5 py-4 print:hidden">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="preview-modal-title" className="font-ui text-[15px] font-bold leading-tight text-ink-900">
              Preview 1:1
            </h2>
            <p id="preview-modal-desc" className="mt-1 truncate font-ui text-[12px] text-ink-500">
              {template.name || 'Dokumen tanpa nama'}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <Tag tone="neutral">
                {template.width_mm} × {previewHeightRounded} mm
              </Tag>
              {paginatedPreview && pagePlans.length > 0 && (
                <Tag tone="brand">
                  Halaman {pageIndex + 1} / {pageCount}
                </Tag>
              )}
              {loopBand && !paginatedPreview && <Tag tone="neutral">Simulasi 3 baris berulang</Tag>}
              <Tag tone="neutral">Skala CSS mm</Tag>
            </div>
          </div>
          <div ref={closeBtnRef} className="shrink-0">
            <IconButton size="sm" label="Tutup preview" onClick={onClose}>
              <X size={16} strokeWidth={2} aria-hidden />
            </IconButton>
          </div>
        </div>
      </header>

      <div className="preview-print-scroll scroll-thin flex min-h-0 flex-1 justify-center overflow-auto bg-ink-50/80 p-5 sm:p-8 print:overflow-visible print:bg-transparent print:p-0">
        <div
          ref={sheetRef}
          className="preview-print-sheet relative shrink-0 overflow-hidden rounded-control border border-ink-200 bg-white shadow-e2 print:rounded-none print:border-0 print:shadow-none"
          style={{
            width: `${template.width_mm}mm`,
            height: `${previewHeightMm}mm`,
          }}
        >
          {paginatedPreview && flowTarget && currentPageMetrics ? (
            <>
              {template.elements.map((el) => {
                const region = printRegions[el.id] as PrintRegion | '' | undefined;
                const { plan, slice, showHdr, tableStartY, tableEndY } = currentPageMetrics;
                if (!region || el.type === 'band') return null;
                if (region === 'pageHeader' || region === 'pageFooter') {
                  return renderSingleItem(el, el.y, undefined, `_p${pageIndex}`);
                }
                if (region === 'firstPageOnly') {
                  return plan.pageIndex === 0 ? renderSingleItem(el, el.y, undefined, `_p${pageIndex}`) : null;
                }
                if (region === 'lastPageOnly') {
                  if (!plan.isLastPage || !paginationLayout?.tailBlockHeightMm) return null;
                  const y = tableEndY + paginationLayout.tailGapFromTableMm + (el.y - paginationLayout.tailAnchorY);
                  return renderSingleItem(el, y, undefined, `_p${pageIndex}`);
                }
                if (plan.flowBandMode && el.id === flowTarget.anchor.id) {
                  return null;
                }
                if (!plan.flowBandMode && el.id === flowTarget.detailTable.id) {
                  return renderSingleItem(el, tableStartY, undefined, `_p${pageIndex}`, slice, showHdr);
                }
                return null;
              })}
              {currentPageMetrics.plan.flowBandMode && flowTarget.kind === 'band' ? (
                <BandFlowPagePreview
                  flowTarget={flowTarget}
                  doc={previewDoc}
                  segments={currentPageMetrics.segSlice}
                  startY={currentPageMetrics.tableStartY}
                  renderSingleItem={renderSingleItem}
                  repeatTableHeader={repeatTableHeaderOnPage(template)}
                  pageSuffix={`_p${pageIndex}`}
                />
              ) : null}
            </>
          ) : (
            template.elements.map((el) => {
              if (isChildOfBand.has(el.id)) return null;

              if (el.type === 'band') {
                return (
                  <React.Fragment key={el.id}>
                    {sampleItems.map((item, rowIdx) => {
                      const rowOffset = rowIdx * bHeight;
                      return bandChildren.map((child) => {
                        const childRelY = child.y - el.y;
                        const actualY = el.y + rowOffset + childRelY;
                        return renderSingleItem(child, actualY, item, `_row${rowIdx}`);
                      });
                    })}
                  </React.Fragment>
                );
              }

              const yMm = el.y + (loopBand && el.y >= loopBand.y + bHeight ? bandShiftY : 0);
              return renderSingleItem(el, yMm);
            })
          )}
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-ink-200 bg-ink-0 px-5 py-3 print:hidden">
        <div className="flex min-w-0 items-center">
          {multiPage ? (
            <div
              className="inline-flex items-center gap-1 rounded-control border border-ink-200 bg-ink-25 p-0.5"
              role="group"
              aria-label="Navigasi halaman preview"
            >
              <IconButton
                size="sm"
                label="Halaman sebelumnya"
                disabled={pageIndex <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="h-7 w-7"
              >
                <ChevronLeft size={16} strokeWidth={2} aria-hidden />
              </IconButton>
              <span className="min-w-[5.5rem] px-2 text-center font-num text-[12px] font-medium tabular-nums text-ink-700">
                {pageIndex + 1} / {pageCount}
              </span>
              <IconButton
                size="sm"
                label="Halaman berikutnya"
                disabled={pageIndex >= pageCount - 1}
                onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
                className="h-7 w-7"
              >
                <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </IconButton>
            </div>
          ) : (
            <p className="font-ui text-[11px] text-ink-500">Data contoh untuk pratinjau layout</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <span className="inline-flex items-center gap-1.5">
              <Printer size={14} strokeWidth={2} aria-hidden />
              Cetak
            </span>
          </Button>
          <Button variant="primary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </footer>
    </ModalShell>
  );
};
