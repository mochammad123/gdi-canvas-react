import { LabelElement, LabelTemplate, PaperPaddingMm } from '../types';
import { getElementBoundsMm } from './bounds';

export type PaperContentBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type PaperAlignH = 'left' | 'center' | 'right';

const clampPad = (value: unknown): number => {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 10) / 10;
};

export const normalizePaperPadding = (padding?: PaperPaddingMm): Required<PaperPaddingMm> => ({
  top: clampPad(padding?.top),
  right: clampPad(padding?.right),
  bottom: clampPad(padding?.bottom),
  left: clampPad(padding?.left),
});

export const paperContentBox = (template: Pick<LabelTemplate, 'width_mm' | 'height_mm' | 'paper_padding_mm'>): PaperContentBox => {
  const pad = normalizePaperPadding(template.paper_padding_mm);
  const paperW = Number(template.width_mm) || 80;
  const paperH = Number(template.height_mm) || 30;
  const width = Math.max(0, Math.round((paperW - pad.left - pad.right) * 10) / 10);
  const height = Math.max(0, Math.round((paperH - pad.top - pad.bottom) * 10) / 10);
  return { left: pad.left, top: pad.top, width, height };
};

export const xForPaperAlignH = (action: PaperAlignH, paperWidthMm: number, padding: PaperPaddingMm | undefined, elementWidthMm: number): number => {
  const pad = normalizePaperPadding(padding);
  const content = paperContentBox({ width_mm: paperWidthMm, height_mm: 0, paper_padding_mm: pad });
  const w = Math.max(0, elementWidthMm);
  if (action === 'left') return content.left;
  if (action === 'right') return Math.max(0, Math.round((paperWidthMm - pad.right - w) * 10) / 10);
  return Math.max(0, Math.round((content.left + (content.width - w) / 2) * 10) / 10);
};

export const alignElementsToPaper = (
  elements: LabelElement[],
  ids: string[],
  paperWidthMm: number,
  padding: PaperPaddingMm | undefined,
  action: PaperAlignH
): LabelElement[] => {
  const idSet = new Set(ids);
  const targets = elements.filter((el) => idSet.has(el.id) && !el.locked);
  if (targets.length === 0) return elements;

  const updates = new Map<string, number>();
  targets.forEach((el) => {
    const bounds = getElementBoundsMm(el);
    updates.set(el.id, xForPaperAlignH(action, paperWidthMm, padding, bounds.width));
  });

  return elements.map((el) => {
    const nextX = updates.get(el.id);
    if (nextX === undefined) return el;
    return { ...el, x: nextX };
  });
};
