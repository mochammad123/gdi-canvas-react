/** @vitest-environment node */
import { describe, expect, it } from 'vitest';
import { LabelElement } from '@/pages/label-designer/types';
import { alignElementsToPaper, normalizePaperPadding, paperContentBox, xForPaperAlignH } from '@/pages/label-designer/utils/paper-layout';

describe('paper-layout', () => {
  it('normalizePaperPadding defaults missing sides to 0', () => {
    expect(normalizePaperPadding(undefined)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(normalizePaperPadding({ left: 10 })).toEqual({ top: 0, right: 0, bottom: 0, left: 10 });
  });

  it('paperContentBox subtracts padding from paper size', () => {
    const box = paperContentBox({ width_mm: 80, height_mm: 30, paper_padding_mm: { left: 10, right: 10, top: 2, bottom: 3 } });
    expect(box).toEqual({ left: 10, top: 2, width: 60, height: 25 });
  });

  it('xForPaperAlignH centers within content box', () => {
    expect(xForPaperAlignH('center', 80, { left: 10, right: 10 }, 60)).toBe(10);
    expect(xForPaperAlignH('left', 80, { left: 5, right: 5 }, 40)).toBe(5);
    expect(xForPaperAlignH('right', 80, { left: 5, right: 5 }, 40)).toBe(35);
  });

  it('alignElementsToPaper updates x for selected elements', () => {
    const elements: LabelElement[] = [
      { id: 'a', type: 'shape', x: 0, y: 0, width: 20, height: 10 },
      { id: 'b', type: 'text', x: 3, y: 1, text: 'x' },
    ];
    const next = alignElementsToPaper(elements, ['a'], 80, { left: 10, right: 10 }, 'center');
    expect(next.find((el) => el.id === 'a')?.x).toBe(30);
    expect(next.find((el) => el.id === 'b')?.x).toBe(3);
  });
});
