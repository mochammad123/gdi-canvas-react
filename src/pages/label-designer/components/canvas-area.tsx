import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { LabelElement, LabelTemplate } from '../types';
import { AlignmentGuide, MarqueeRectMm, MousePositionMm, normalizePaperPadding, paperContentBox, ResizeHandle, RULER_SIZE_PX } from '../utils';
import { CanvasElement } from './canvas-element';
import { IconButton } from '../ui';

interface CanvasAreaProps {
  template: LabelTemplate;
  selectedIds: string[];
  editingTextId: string | null;
  scale: number;
  zoom: number;
  canvasWidthPx: number;
  canvasHeightPx: number;
  effectiveHeightMm: number;
  canvasRef: React.RefObject<HTMLDivElement>;
  alignmentGuides: AlignmentGuide[];
  marquee: MarqueeRectMm | null;
  mouseMm: MousePositionMm | null;
  onSelect: (id: string | null, additive?: boolean) => void;
  onPointerDown: (e: React.PointerEvent, element: LabelElement) => void;
  onResizePointerDown: (e: React.PointerEvent, element: LabelElement, handle: ResizeHandle) => void;
  onKeyboardSelect: (element: LabelElement, additive: boolean) => void;
  onMarqueeStart: (e: React.PointerEvent) => void;
  onCanvasMouseMove: (e: React.PointerEvent) => void;
  onCanvasMouseLeave: () => void;
  onCanvasDragOver: (e: React.DragEvent) => void;
  onCanvasDrop: (e: React.DragEvent) => void;
  onContextMenu: (e: React.MouseEvent, elementId?: string) => void;
  onWheel: (deltaY: number) => void;
  onChangeZoom: (zoom: number | ((prev: number) => number)) => void;
  onStartTextEdit: (id: string) => void;
  onChangeTextEdit: (id: string, text: string) => void;
  onCommitTextEdit: () => void;
  onCancelTextEdit: () => void;
}

const buildTicks = (lengthMm: number, step = 5) => {
  const ticks: number[] = [];
  for (let v = 0; v <= lengthMm; v += step) ticks.push(v);
  return ticks;
};

const ZOOM_BUTTON_STEP = 0.1;
const RULER_BG = '#eff0f6';
const RULER_BORDER = '#b7becb';
const GUIDE_COLOR = '#616bb0';
const SNAP_COLOR = '#22c55e';

const formatMm = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ','));

export const CanvasArea: React.FC<CanvasAreaProps> = ({
  template,
  selectedIds,
  editingTextId,
  scale,
  zoom,
  canvasWidthPx,
  canvasHeightPx,
  effectiveHeightMm,
  canvasRef,
  alignmentGuides,
  marquee,
  mouseMm,
  onSelect,
  onPointerDown,
  onResizePointerDown,
  onKeyboardSelect,
  onMarqueeStart,
  onCanvasMouseMove,
  onCanvasMouseLeave,
  onCanvasDragOver,
  onCanvasDrop,
  onContextMenu,
  onWheel,
  onChangeZoom,
  onStartTextEdit,
  onChangeTextEdit,
  onCommitTextEdit,
  onCancelTextEdit,
}) => {
  const viewportRef = useRef<HTMLElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const pinchRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const topTicks = useMemo(() => buildTicks(template.width_mm), [template.width_mm]);
  const leftTicks = useMemo(() => buildTicks(effectiveHeightMm), [effectiveHeightMm]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      onWheel(e.deltaY);
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [onWheel]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      pinchRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchRef.current.size === 2) {
        const [a, b] = Array.from(pinchRef.current.values());
        pinchStartRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
        onCommitTextEdit();
        onSelect(null);
      }
    },
    [zoom, onCommitTextEdit, onSelect]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!pinchRef.current.has(e.pointerId)) {
        onCanvasMouseMove(e);
        return;
      }
      pinchRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchRef.current.size === 2 && pinchStartRef.current) {
        const [a, b] = Array.from(pinchRef.current.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const ratio = dist / Math.max(1, pinchStartRef.current.dist);
        onChangeZoom(pinchStartRef.current.zoom * ratio);
      }
    },
    [onCanvasMouseMove, onChangeZoom]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    pinchRef.current.delete(e.pointerId);
    if (pinchRef.current.size < 2) pinchStartRef.current = null;
  }, []);

  const handleFitScreen = useCallback(() => {
    const node = viewportRef.current;
    if (!node) return;
    const baseWidthPx = canvasWidthPx / zoom + RULER_SIZE_PX;
    const baseHeightPx = canvasHeightPx / zoom + RULER_SIZE_PX;
    if (baseWidthPx <= 0 || baseHeightPx <= 0) return;
    const availableW = node.clientWidth - 48;
    const availableH = node.clientHeight - 88;
    const next = Math.min(availableW / baseWidthPx, availableH / baseHeightPx, 2.5);
    onChangeZoom(Math.max(0.5, Math.round(next * 100) / 100));
  }, [canvasWidthPx, canvasHeightPx, zoom, onChangeZoom]);

  const paperPad = useMemo(() => normalizePaperPadding(template.paper_padding_mm), [template.paper_padding_mm]);
  const contentBoxMm = useMemo(
    () => paperContentBox({ width_mm: template.width_mm, height_mm: effectiveHeightMm, paper_padding_mm: template.paper_padding_mm }),
    [template.width_mm, effectiveHeightMm, template.paper_padding_mm]
  );
  const showPaperPadding = paperPad.top > 0 || paperPad.right > 0 || paperPad.bottom > 0 || paperPad.left > 0;

  const metaLeft = `PAPER · ${formatMm(template.width_mm)} × ${formatMm(effectiveHeightMm)} MM`;
  const metaRight = `Skala ${Math.round(zoom * 100)}% · 300 DPI · 1 halaman${
    template.auto_height ? ' · tinggi auto' : ''
  }${mouseMm ? ` · ${formatMm(mouseMm.x)}, ${formatMm(mouseMm.y)} mm` : ''}`;

  return (
    <div className="relative isolate flex min-w-0 flex-1 flex-col bg-ink-50">
      <div className="flex h-9 w-full shrink-0 items-center justify-between gap-4 px-5">
        <span className="min-w-0 truncate font-ui text-[11px] font-bold uppercase leading-none tracking-[1.4px] text-ink-400">{metaLeft}</span>
        <span className="min-w-0 truncate text-right font-num text-[11px] leading-none text-ink-400">{metaRight}</span>
      </div>

      <main
        ref={viewportRef}
        className="scroll-thin min-h-0 flex-1 overflow-auto overscroll-contain px-6 pb-24 pt-5"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            if (editingTextId) onCommitTextEdit();
            onSelect(null);
          }
        }}
      >
        <div className="flex w-max min-w-full flex-col items-center">
          <div className="relative" style={{ paddingLeft: RULER_SIZE_PX, paddingTop: RULER_SIZE_PX }}>
            {/* Corner */}
            <div
              className="absolute left-0 top-0 z-20 border-b border-r"
              style={{ width: RULER_SIZE_PX, height: RULER_SIZE_PX, background: RULER_BG, borderColor: RULER_BORDER }}
            />

            {/* Top ruler */}
            <div
              className="absolute top-0 z-20 overflow-hidden border-b"
              style={{ left: RULER_SIZE_PX, height: RULER_SIZE_PX, width: canvasWidthPx, background: RULER_BG, borderColor: RULER_BORDER }}
            >
              {topTicks.map((mm) => (
                <div key={`tx-${mm}`} className="absolute bottom-0 top-0" style={{ left: mm * scale }}>
                  <div className={mm % 10 === 0 ? 'h-full w-px' : 'absolute bottom-0 h-2 w-px'} style={{ background: RULER_BORDER }} />
                  {mm % 10 === 0 && <span className="absolute left-0.5 top-0.5 font-num text-[9px] leading-none text-ink-500">{mm}</span>}
                </div>
              ))}
              {mouseMm && (
                <div className="pointer-events-none absolute bottom-0 top-0 w-px" style={{ left: mouseMm.x * scale, background: SNAP_COLOR }} />
              )}
            </div>

            {/* Left ruler */}
            <div
              className="absolute left-0 z-20 overflow-hidden border-r"
              style={{ top: RULER_SIZE_PX, width: RULER_SIZE_PX, height: canvasHeightPx, background: RULER_BG, borderColor: RULER_BORDER }}
            >
              {leftTicks.map((mm) => (
                <div key={`ty-${mm}`} className="absolute left-0 right-0" style={{ top: mm * scale }}>
                  <div className={mm % 10 === 0 ? 'h-px w-full' : 'absolute right-0 h-px w-2'} style={{ background: RULER_BORDER }} />
                  {mm % 10 === 0 && <span className="absolute left-0.5 top-0.5 font-num text-[9px] leading-none text-ink-500">{mm}</span>}
                </div>
              ))}
              {mouseMm && (
                <div className="pointer-events-none absolute left-0 right-0 h-px" style={{ top: mouseMm.y * scale, background: SNAP_COLOR }} />
              )}
            </div>

            {/* Printable canvas */}
            <div
              ref={canvasRef}
              onPointerDown={(e) => {
                handlePointerDown(e);
                onMarqueeStart(e);
              }}
              onPointerMove={handlePointerMove}
              onPointerLeave={(e) => {
                handlePointerUp(e);
                setIsDragOver(false);
                onCanvasMouseLeave();
              }}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onDragOver={(e) => {
                onCanvasDragOver(e);
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                setIsDragOver(false);
                onCanvasDrop(e);
              }}
              onContextMenu={(e) => {
                if (e.target === e.currentTarget) onContextMenu(e);
              }}
              style={{
                width: `${canvasWidthPx}px`,
                height: `${canvasHeightPx}px`,
                touchAction: 'pan-x pan-y',
                boxShadow: '0 4px 14px #0f163f1f',
                borderColor: isDragOver ? '#616bb0' : '#d2d2d4',
              }}
              className={`label-designer-canvas-paper relative overflow-visible rounded-card border bg-white ${isDragOver ? 'ring-2 ring-brand-400' : ''}`}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-10 rounded-t-card"
                style={{ height: '4px', background: '#0f163f' }}
                aria-hidden="true"
              />

              <div
                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #8e8f93 1px, transparent 1px), linear-gradient(to bottom, #8e8f93 1px, transparent 1px)',
                  backgroundSize: `${scale}px ${scale}px`,
                }}
              />

              {showPaperPadding && (
                <>
                  {paperPad.top > 0 && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-[5] bg-brand-900/6"
                      style={{ top: 0, height: paperPad.top * scale }}
                      aria-hidden
                    />
                  )}
                  {paperPad.bottom > 0 && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-[5] bg-brand-900/6"
                      style={{ bottom: 0, height: paperPad.bottom * scale }}
                      aria-hidden
                    />
                  )}
                  {paperPad.left > 0 && (
                    <div
                      className="pointer-events-none absolute z-[5] bg-brand-900/6"
                      style={{
                        left: 0,
                        top: paperPad.top * scale,
                        width: paperPad.left * scale,
                        height: contentBoxMm.height * scale,
                      }}
                      aria-hidden
                    />
                  )}
                  {paperPad.right > 0 && (
                    <div
                      className="pointer-events-none absolute z-[5] bg-brand-900/6"
                      style={{
                        right: 0,
                        top: paperPad.top * scale,
                        width: paperPad.right * scale,
                        height: contentBoxMm.height * scale,
                      }}
                      aria-hidden
                    />
                  )}
                  <div
                    className="pointer-events-none absolute z-[6] rounded-sm border border-dashed border-brand-400/70"
                    style={{
                      left: contentBoxMm.left * scale,
                      top: contentBoxMm.top * scale,
                      width: contentBoxMm.width * scale,
                      height: contentBoxMm.height * scale,
                    }}
                    aria-hidden
                  />
                </>
              )}

              {alignmentGuides.map((guide) =>
                guide.orientation === 'vertical' ? (
                  <div
                    key={`v-${guide.positionMm}`}
                    className="pointer-events-none absolute bottom-0 top-0 z-40 w-px"
                    style={{ left: `${guide.positionMm * scale}px`, background: GUIDE_COLOR }}
                  />
                ) : (
                  <div
                    key={`h-${guide.positionMm}`}
                    className="pointer-events-none absolute left-0 right-0 z-40 h-px"
                    style={{ top: `${guide.positionMm * scale}px`, background: GUIDE_COLOR }}
                  />
                )
              )}

              {marquee && (
                <div
                  className="pointer-events-none absolute z-50 rounded-[2px] border bg-brand-500/10"
                  style={{
                    left: `${marquee.left * scale}px`,
                    top: `${marquee.top * scale}px`,
                    width: `${(marquee.right - marquee.left) * scale}px`,
                    height: `${(marquee.bottom - marquee.top) * scale}px`,
                    borderColor: GUIDE_COLOR,
                  }}
                />
              )}

              {[...template.elements]
                .sort((a, b) => (a.type === 'band' ? -1 : b.type === 'band' ? 1 : 0))
                .map((el) => (
                  <CanvasElement
                    key={el.id}
                    element={el}
                    isSelected={selectedSet.has(el.id)}
                    isEditing={el.id === editingTextId}
                    showResizeHandles={selectedSet.has(el.id) && selectedIds.length === 1 && editingTextId !== el.id}
                    scale={scale}
                    zoom={zoom}
                    onPointerDown={onPointerDown}
                    onResizePointerDown={onResizePointerDown}
                    onKeyboardSelect={onKeyboardSelect}
                    onContextMenu={onContextMenu}
                    onStartTextEdit={onStartTextEdit}
                    onChangeTextEdit={onChangeTextEdit}
                    onCommitTextEdit={onCommitTextEdit}
                    onCancelTextEdit={onCancelTextEdit}
                  />
                ))}
            </div>
          </div>
        </div>
      </main>

      {/* Floating zoom bar */}
      <div
        className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-ink-200 bg-ink-0 px-1 py-1 shadow-e2"
        role="group"
        aria-label="Kontrol zoom canvas"
      >
        <IconButton
          size="sm"
          label="Perkecil tampilan"
          onClick={() => onChangeZoom((prev) => Math.max(0.5, prev - ZOOM_BUTTON_STEP))}
          className="rounded-full"
        >
          <Minus size={13} />
        </IconButton>
        <span className="min-w-11 text-center font-num text-[12px] text-ink-800" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <IconButton
          size="sm"
          label="Perbesar tampilan"
          onClick={() => onChangeZoom((prev) => Math.min(2.5, prev + ZOOM_BUTTON_STEP))}
          className="rounded-full"
        >
          <Plus size={13} />
        </IconButton>
        <span className="h-3.5 w-px shrink-0 bg-ink-200" aria-hidden="true" />
        <button
          type="button"
          onClick={handleFitScreen}
          title="Sesuaikan zoom agar kertas pas di layar"
          className="inline-flex h-7 items-center gap-1 rounded-full px-2 font-ui text-[12px] font-semibold text-ink-600 outline-none transition-colors hover:bg-ink-50 hover:text-ink-800 focus-visible:ring-2 focus-visible:ring-brand-400"
        >
          <Maximize2 size={12} />
          <span>Fit layar</span>
        </button>
      </div>
    </div>
  );
};
