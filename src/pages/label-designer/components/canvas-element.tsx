import React, { useEffect, useRef } from 'react';
import { LabelElement } from '../types';
import { getElementBoundsMm, getResizeHandlesForType, ResizeHandle } from '../utils';
import { BarcodeVisual } from './barcode-visual';
import { CellShapeMark, cellShapeSize } from './cell-shape';
import { Icon } from './icons';

interface CanvasElementProps {
  element: LabelElement;
  isSelected: boolean;
  isEditing: boolean;
  showResizeHandles: boolean;
  scale: number;
  zoom: number;
  onPointerDown: (e: React.PointerEvent, element: LabelElement) => void;
  onResizePointerDown: (e: React.PointerEvent, element: LabelElement, handle: ResizeHandle) => void;
  onKeyboardSelect: (element: LabelElement, additive: boolean) => void;
  onContextMenu: (e: React.MouseEvent, elementId: string) => void;
  onStartTextEdit: (id: string) => void;
  onChangeTextEdit: (id: string, text: string) => void;
  onCommitTextEdit: () => void;
  onCancelTextEdit: () => void;
}
const HANDLE_CURSOR: Record<ResizeHandle, string> = {
  nw: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  se: 'nwse-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

const HANDLE_STYLE: Record<ResizeHandle, React.CSSProperties> = {
  nw: { left: -12, top: -12 },
  ne: { right: -12, top: -12 },
  sw: { left: -12, bottom: -12 },
  se: { right: -12, bottom: -12 },
  n: { left: '50%', top: -12, transform: 'translateX(-50%)' },
  s: { left: '50%', bottom: -12, transform: 'translateX(-50%)' },
  e: { right: -12, top: '50%', transform: 'translateY(-50%)' },
  w: { left: -12, top: '50%', transform: 'translateY(-50%)' },
};

const SELECTION_LABEL: Record<LabelElement['type'], string> = {
  text: 'Teks',
  barcode: 'Barcode',
  line: 'Garis',
  shape: 'Bentuk',
  image: 'Gambar',
  table: 'Tabel',
  band: 'Area berulang',
};

/**
 * Menghitung ukuran font efektif jika kotak area (width & height) sudah penuh (auto-shrink).
 */
const getAutoFitFontSize = (
  text: string,
  widthPx: number,
  heightPx: number,
  initialFontSizePx: number,
  bold: boolean,
  zoom: number,
  fontFamily?: string
): number => {
  if (typeof document === 'undefined' || !text || widthPx <= 0 || heightPx <= 0) {
    return initialFontSizePx;
  }

  let measureDiv = document.getElementById('knitto-text-measurer') as HTMLDivElement | null;
  if (!measureDiv) {
    measureDiv = document.createElement('div');
    measureDiv.id = 'knitto-text-measurer';
    measureDiv.style.position = 'fixed';
    measureDiv.style.visibility = 'hidden';
    measureDiv.style.pointerEvents = 'none';
    measureDiv.style.left = '-9999px';
    measureDiv.style.top = '-9999px';
    measureDiv.style.zIndex = '-9999';
    document.body.appendChild(measureDiv);
  }

  measureDiv.style.width = `${widthPx}px`;
  measureDiv.style.lineHeight = '1.1';
  measureDiv.style.whiteSpace = 'normal';
  measureDiv.style.wordBreak = 'break-word';
  measureDiv.style.fontFamily = fontFamily ? `${fontFamily}, sans-serif` : 'Arial, Helvetica, sans-serif';
  measureDiv.style.fontWeight = bold ? '700' : '400';
  measureDiv.style.boxSizing = 'border-box';
  measureDiv.style.padding = '1px 2px';
  measureDiv.textContent = text;

  // Cek dulu di ukuran awal: jika sudah muat, langsung pakai ukuran awal
  measureDiv.style.fontSize = `${initialFontSizePx}px`;
  if (measureDiv.scrollHeight <= heightPx) {
    return initialFontSizePx;
  }

  // Jika kepenuhan (overflow), kecilkan font secara bertahap menggunakan binary search
  const minFontPx = Math.max(4 * zoom, 4);
  let low = minFontPx;
  let high = initialFontSizePx - 0.5;
  let bestFit = minFontPx;

  for (let i = 0; i < 8; i++) {
    const mid = Math.round(((low + high) / 2) * 10) / 10;
    measureDiv.style.fontSize = `${mid}px`;
    if (measureDiv.scrollHeight <= heightPx) {
      bestFit = mid;
      low = mid + 0.5;
    } else {
      high = mid - 0.5;
    }
    if (low > high) break;
  }

  return bestFit;
};

export const CanvasElement: React.FC<CanvasElementProps> = ({
  element,
  isSelected,
  isEditing,
  showResizeHandles,
  scale,
  zoom,
  onPointerDown,
  onResizePointerDown,
  onKeyboardSelect,
  onContextMenu,
  onStartTextEdit,
  onChangeTextEdit,
  onCommitTextEdit,
  onCancelTextEdit,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const posX = Number(element.x) || 0;
  const posY = Number(element.y) || 0;
  const leftPx = posX * scale;
  const topPx = posY * scale;
  const align = element.type === 'text' ? element.align || 'left' : 'left';
  const estimatedBounds =
    element.type === 'text' || element.type === 'line' || element.type === 'table' || element.type === 'band' ? getElementBoundsMm(element) : null;
  const widthPx = element.width ? element.width * scale : showResizeHandles && estimatedBounds ? estimatedBounds.width * scale : undefined;
  const heightPx = element.height
    ? element.height * scale
    : showResizeHandles && (element.type === 'text' || element.type === 'table' || element.type === 'band') && estimatedBounds
      ? estimatedBounds.height * scale
      : undefined;
  const fontSizePx = (Number(element.fontSize) || 10) * zoom;
  const effectiveFontSizePx =
    element.type === 'text' && element.width && element.height
      ? getAutoFitFontSize(element.text || '', widthPx || 0, heightPx || 0, fontSizePx, Boolean(element.bold), zoom, element.fontFamily)
      : fontSizePx;
  const handles = getResizeHandlesForType(element.type);
  const hasTextBox = element.type === 'text' && (Boolean(element.width) || Boolean(element.height));
  const tableColumns = element.type === 'table' ? element.columns || [] : [];
  const tableColTotal = tableColumns.reduce((sum, col) => sum + (Number(col.width) || 0), 0);
  const colWidthPct = (w?: number) => {
    if (tableColTotal > 0) return `${((Number(w) || 0) / tableColTotal) * 100}%`;
    return `${100 / Math.max(1, tableColumns.length)}%`;
  };
  // Lebar kolom dalam mm, dipakai menghitung ukuran bentuk sel
  const colWidthMm = (w?: number) => (tableColTotal > 0 ? ((Number(w) || 0) / tableColTotal) * (Number(element.width) || 74) : 20);
  const renderCellShape = (col: (typeof tableColumns)[number]) => {
    const size = cellShapeSize(col, colWidthMm(col.width), element.rowHeight || 5.5, element.cellPadding ?? 1.0);
    return (
      <CellShapeMark
        shape={col.cellShape || 'box'}
        widthMm={size.widthMm}
        heightMm={size.heightMm}
        pxPerMm={scale}
        align={col.align}
        valign={col.valign}
      />
    );
  };

  useEffect(() => {
    if (!isEditing || !inputRef.current) return;
    inputRef.current.focus();
    inputRef.current.select();
  }, [isEditing]);

  return (
    <div
      tabIndex={element.locked ? -1 : 0}
      role="button"
      aria-label={`${element.type === 'text' ? `Teks: ${element.text || '(kosong)'}` : `Elemen ${element.type}`}${isSelected ? ' (terpilih)' : ''}`}
      aria-pressed={isSelected}
      onKeyDown={(e) => {
        if (isEditing) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onKeyboardSelect(element, e.shiftKey || e.ctrlKey || e.metaKey);
        } else if (e.key === 'F2' && element.type === 'text' && isSelected && !element.locked) {
          e.preventDefault();
          onStartTextEdit(element.id);
        }
      }}
      onPointerDown={(e) => {
        if (isEditing) {
          e.stopPropagation();
          return;
        }
        if (element.type === 'text' && !element.locked && isSelected && e.pointerType === 'touch') {
          e.stopPropagation();
          onPointerDown(e, element);
          onStartTextEdit(element.id);
          return;
        }
        onPointerDown(e, element);
      }}
      onClick={(e) => {
        // Seleksi sudah di-handle di onPointerDown (hindari double-toggle Ctrl+klik)
        e.stopPropagation();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (element.type === 'text' && !element.locked) {
          onStartTextEdit(element.id);
        }
      }}
      onContextMenu={(e) => onContextMenu(e, element.id)}
      style={{
        left: `${leftPx}px`,
        top: `${topPx}px`,
        width: widthPx ? `${widthPx}px` : undefined,
        height: heightPx ? `${heightPx}px` : undefined,
        position: 'absolute',
      }}
      className={`transition-shadow ${isEditing ? 'z-50 cursor-text' : element.locked ? 'cursor-not-allowed' : 'cursor-move'} ${
        element.type === 'band'
          ? isSelected
            ? 'z-[5] rounded-[3px] bg-brand-50/30 ring-2 ring-brand-500 ring-offset-1'
            : 'z-[1] hover:ring-1 hover:ring-brand-400'
          : isSelected
            ? element.locked
              ? 'z-30 rounded-[3px] bg-warning-surface/60 ring-2 ring-warning-500 ring-offset-1'
              : element.bandId
                ? 'z-30 rounded-[3px] bg-brand-50/50 ring-2 ring-brand-500 ring-offset-1'
                : 'z-30 rounded-[3px] bg-brand-50/40 ring-2 ring-brand-500 ring-offset-1'
            : 'z-20 hover:ring-1 hover:ring-ink-300'
      }`}
    >
      {element.locked && (
        <span className="pointer-events-none absolute -right-1.5 -top-2 z-50 flex h-4 items-center gap-0.5 rounded-control border border-warning-500 bg-warning-surface px-1 font-ui text-[9px] leading-none text-warning-500">
          <Icon name="lock" size={9} />
          <span>lock</span>
        </span>
      )}
      {element.bandId && element.type !== 'band' && (
        <span className="pointer-events-none absolute -top-3 left-0 z-40 flex h-4 items-center gap-0.5 rounded-control border border-brand-700 bg-brand-100 px-1 font-code text-[9px] leading-none text-brand-700">
          <Icon name="loop" size={9} />
          <span>loop</span>
        </span>
      )}
      {isSelected && !isEditing && (
        <span className="pointer-events-none absolute -top-5 left-0 z-40 flex h-4 max-w-full items-center truncate rounded-control border border-brand-700 bg-brand-100 px-1.5 font-ui text-[9px] font-semibold uppercase leading-none tracking-[0.8px] text-brand-700">
          {SELECTION_LABEL[element.type]}
        </span>
      )}
      {element.type === 'text' &&
        (isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={element.text || ''}
            onChange={(e) => onChangeTextEdit(element.id, e.target.value)}
            onBlur={onCommitTextEdit}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') {
                e.preventDefault();
                onCommitTextEdit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onCancelTextEdit();
              }
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            style={{
              fontSize: `${effectiveFontSizePx}px`,
              fontWeight: element.bold ? 700 : 400,
              lineHeight: 1.1,
              fontFamily: element.fontFamily ? `${element.fontFamily}, sans-serif` : 'Arial, Helvetica, sans-serif',
              textAlign: align,
              width: '100%',
              height: heightPx ? '100%' : undefined,
              minWidth: '4ch',
            }}
            className="box-border rounded-[3px] border border-brand-500 bg-white px-0.5 py-0.2 text-black outline-none"
          />
        ) : (
          <div
            title={
              effectiveFontSizePx < fontSizePx
                ? `Auto-shrink: ${Math.round((effectiveFontSizePx / zoom) * 10) / 10}px (asli: ${element.fontSize}px)`
                : undefined
            }
            style={{
              fontSize: `${effectiveFontSizePx}px`,
              fontWeight: element.bold ? 700 : 400,
              lineHeight: 1.1,
              whiteSpace: hasTextBox && element.width ? 'normal' : 'nowrap',
              overflow: hasTextBox ? 'hidden' : undefined,
              wordBreak: hasTextBox && element.width ? 'break-word' : undefined,
              fontFamily: element.fontFamily ? `${element.fontFamily}, sans-serif` : 'Arial, Helvetica, sans-serif',
              textAlign: align,
              width: '100%',
              height: heightPx ? '100%' : undefined,
            }}
            className="px-0.5 py-0.2 select-none text-black box-border"
          >
            {element.text}
          </div>
        ))}

      {element.type === 'barcode' && (
        <div className="flex flex-col items-start select-none">
          <BarcodeVisual widthPx={(Number(element.width) || 34) * scale} heightPx={(Number(element.height) || 7.5) * scale} text={element.text} />
        </div>
      )}

      {element.type === 'line' && (
        <div
          style={{
            width: `${(Number(element.width) || 76) * scale}px`,
            borderTop: element.dashed ? '1.5px dashed #000' : '1.5px solid #000',
            height: '2px',
          }}
          className="my-1 select-none"
        />
      )}

      {element.type === 'shape' && (
        <div
          style={{
            width: `${(Number(element.width) || 20) * scale}px`,
            height: `${(Number(element.height) || 20) * scale}px`,
            borderRadius: element.shape === 'circle' ? '50%' : 0,
            border: element.dashed ? '1.5px dashed #000' : '1.5px solid #000',
          }}
          className="select-none"
        />
      )}

      {element.type === 'image' && (
        <div
          style={{
            width: `${(Number(element.width) || 15) * scale}px`,
            height: `${(Number(element.height) || 15) * scale}px`,
          }}
          className="flex select-none items-center justify-center overflow-hidden border border-dashed border-ink-300 bg-ink-25"
        >
          {element.src ? (
            <img
              src={element.src}
              alt="Preview"
              className="pointer-events-none h-full w-full object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
                const parent = (e.currentTarget as HTMLElement).parentElement;
                if (parent) {
                  const fallback = parent.querySelector('.image-tag-fallback');
                  if (fallback) (fallback as HTMLElement).style.display = 'flex';
                }
              }}
            />
          ) : null}
          <div
            className="image-tag-fallback flex flex-col items-center justify-center p-1 text-center text-ink-400"
            style={{ display: element.src && !element.src.startsWith('{{') ? 'none' : 'flex' }}
          >
            <Icon name="image" size={16} className="text-ink-300" />
            <span className="max-w-full truncate font-code text-[9px] font-medium text-ink-500">{element.src || 'Pilih gambar'}</span>
          </div>
        </div>
      )}

      {element.type === 'table' && (
        <div
          style={{
            width: widthPx ? `${widthPx}px` : '100%',
            fontFamily: element.fontFamily ? `${element.fontFamily}, sans-serif` : 'Tahoma, sans-serif',
            fontSize: `${(Number(element.fontSize) || 9) * zoom}px`,
          }}
          className="flex select-none flex-col overflow-hidden rounded-control border border-brand-500 bg-white"
        >
          <div className="flex items-center justify-between border-b border-brand-500 bg-brand-100 px-1.5 py-0.5 font-code text-[9px] font-medium text-brand-700">
            <span className="inline-flex items-center gap-1">
              <Icon name="loop" size={10} />
              <span>Looping: [ {element.dataKey || 'data'} ]</span>
            </span>
            <span className="font-ui text-[8px] text-brand-500">Auto-push Y saat cetak</span>
          </div>

          <table className={`w-full table-fixed ${element.fullBorder ? 'border-collapse border border-black' : 'border-collapse'}`}>
            {element.showHeader !== false && (
              <thead>
                <tr className={element.fullBorder ? 'font-bold' : 'border-b-2 border-black font-bold'}>
                  {(element.columns || []).map((col, idx) => (
                    <th
                      key={idx}
                      style={{
                        width: colWidthPct(col.width),
                        textAlign: col.headerAlign || element.headerAlign || col.align || 'left',
                        verticalAlign: col.headerValign || 'middle',
                        padding: `${(element.cellPadding ?? 1.0) * scale * 0.3}px ${(element.cellPadding ?? 1.0) * scale * 0.8}px`,
                      }}
                      className={`truncate text-black leading-tight ${element.fullBorder ? 'border border-black' : ''}`}
                    >
                      {col.title}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {/* Row sample 1 */}
              <tr
                style={
                  element.autoRowHeight
                    ? { minHeight: `${(element.rowHeight || 5.5) * scale}px` }
                    : { height: `${(element.rowHeight || 5.5) * scale}px` }
                }
                className={element.fullBorder ? '' : 'border-b border-dashed border-ink-200'}
              >
                {(element.columns || []).map((col, idx) => (
                  <td
                    key={idx}
                    style={{
                      width: colWidthPct(col.width),
                      textAlign: col.align || 'left',
                      verticalAlign: col.valign || 'middle',
                      padding: `${(element.cellPadding ?? 1.0) * scale * 0.3}px ${(element.cellPadding ?? 1.0) * scale * 0.8}px`,
                    }}
                    className={`${
                      element.autoRowHeight ? 'break-words whitespace-normal' : 'truncate'
                    } text-black leading-tight ${element.fullBorder ? 'border border-black' : ''}`}
                  >
                    {col.cellShape
                      ? renderCellShape(col)
                      : col.key === 'qty'
                        ? '10 Roll'
                        : col.key === 'kain'
                          ? element.autoRowHeight
                            ? 'Cotton Combed 30s Soft Premium Handfeel Extra Long Text'
                            : 'Cotton Combed 30s'
                          : `{${col.key}}`}
                  </td>
                ))}
              </tr>
              {/* Row sample 2 */}
              <tr
                style={
                  element.autoRowHeight
                    ? { minHeight: `${(element.rowHeight || 5.5) * scale}px` }
                    : { height: `${(element.rowHeight || 5.5) * scale}px` }
                }
              >
                {(element.columns || []).map((col, idx) => (
                  <td
                    key={idx}
                    style={{
                      width: colWidthPct(col.width),
                      textAlign: col.align || 'left',
                      verticalAlign: col.valign || 'middle',
                      padding: `${(element.cellPadding ?? 1.0) * scale * 0.3}px ${(element.cellPadding ?? 1.0) * scale * 0.8}px`,
                    }}
                    className={`${
                      element.autoRowHeight ? 'break-words whitespace-normal' : 'truncate'
                    } text-black leading-tight ${element.fullBorder ? 'border border-black' : ''}`}
                  >
                    {col.cellShape ? renderCellShape(col) : col.key === 'qty' ? '5 Roll' : col.key === 'kain' ? 'Fleece Pe Soft' : `{${col.key}}`}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {element.type === 'band' && (
        <div
          style={{
            width: widthPx ? `${widthPx}px` : '100%',
            height: heightPx ? `${heightPx}px` : `${8 * scale}px`,
          }}
          className="relative flex select-none flex-col justify-between overflow-hidden rounded-[3px] border-2 border-dashed border-brand-500 bg-brand-50/30"
        >
          <div className="flex items-center justify-between border-b border-brand-200 bg-brand-100 px-1.5 py-0.5 font-code text-[9px] tracking-tight text-brand-700">
            <span className="flex items-center gap-1 font-bold">
              <Icon name="loop" size={11} />
              <span>AREA DATA BERULANG: [ {element.dataKey || 'data'} ]</span>
            </span>
            <span className="font-ui text-[8px] text-brand-500">Tinggi 1 baris: {element.height || 8}mm</span>
          </div>

          <div className="pointer-events-none flex flex-1 items-center justify-center px-2 text-center opacity-50">
            <span className="font-ui text-[10px] font-medium italic text-brand-700">
              Drag teks / variabel ke sini sebagai template 1 baris (otomatis diulang)
            </span>
          </div>

          <div className="pointer-events-none border-t border-dashed border-brand-200 px-1 py-0.5 text-right font-code text-[8px] text-brand-500">
            Batas baris template (Auto-push Y saat cetak)
          </div>
        </div>
      )}

      {showResizeHandles &&
        !element.locked &&
        handles.map((handle) => (
          <div
            key={handle}
            onPointerDown={(e) => {
              e.stopPropagation();
              onResizePointerDown(e, element, handle);
            }}
            className="absolute z-50 flex h-6 w-6 items-center justify-center"
            style={{ ...HANDLE_STYLE[handle], cursor: HANDLE_CURSOR[handle], touchAction: 'none' }}
            aria-hidden="true"
          >
            <span className="h-2.5 w-2.5 rounded-full border border-brand-600 bg-ink-0 shadow-e1" aria-hidden="true" />
          </div>
        ))}
    </div>
  );
};
