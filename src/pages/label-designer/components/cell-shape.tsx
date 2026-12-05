import React from 'react';
import { CellShape, TextAlign, TextValign } from '../types';

/** Ukuran bentuk sel: 0 = otomatis (ikut tinggi baris); satu sisi saja = persegi. */
export const cellShapeSize = (
  col: { cellShapeWidth?: number; cellShapeHeight?: number },
  cellWidthMm: number,
  rowHeightMm: number,
  paddingMm: number
): { widthMm: number; heightMm: number } => {
  let w = Number(col.cellShapeWidth) || 0;
  let h = Number(col.cellShapeHeight) || 0;
  const maxW = cellWidthMm - 2 * paddingMm;
  const maxH = rowHeightMm - 2 * paddingMm;

  if (w <= 0 && h <= 0) {
    const size = Math.max(1.5, Math.min(maxW, maxH));
    return { widthMm: size, heightMm: size };
  }
  if (w <= 0) w = h;
  if (h <= 0) h = w;
  if (maxW > 0 && w > maxW) w = maxW;
  if (maxH > 0 && h > maxH) h = maxH;
  return { widthMm: w, heightMm: h };
};

interface CellShapeMarkProps {
  shape: CellShape;
  widthMm: number;
  heightMm: number;
  pxPerMm: number;
  align?: TextAlign;
  valign?: TextValign;
}

/** Kotak/lingkaran di dalam sel tabel (outline saja). */
export const CellShapeMark: React.FC<CellShapeMarkProps> = ({ shape, widthMm, heightMm, pxPerMm, align = 'left', valign = 'middle' }) => (
  <div
    className="flex w-full"
    style={{
      justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
      alignItems: valign === 'top' ? 'flex-start' : valign === 'bottom' ? 'flex-end' : 'center',
      minHeight: heightMm * pxPerMm,
    }}
  >
    <div
      className="shrink-0 border border-black"
      style={{ width: widthMm * pxPerMm, height: heightMm * pxPerMm, borderRadius: shape === 'circle' ? '50%' : 0 }}
    />
  </div>
);
