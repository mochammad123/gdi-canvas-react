import { describe, expect, it } from 'vitest';
import {
  detectLayoutProfile,
  validateLayout,
  validateLayoutPrintHints,
  type TemplateWithSample,
} from '../../pages/label-designer/utils/validate-layout';

const labelTpl = (): TemplateWithSample => ({
  name: 'L',
  width_mm: 80,
  height_mm: 30,
  auto_height: false,
  elements: [{ id: 'a', type: 'text', x: 2, y: 2, text: '{{x}}', fontSize: 10 }],
  sample_data: { x: '1' },
});

const strukTpl = (): TemplateWithSample => ({
  name: 'S',
  width_mm: 80,
  height_mm: 40,
  auto_height: true,
  elements: [
    { id: 'b', type: 'band', x: 2, y: 10, height: 6, dataKey: 'items' },
    { id: 't', type: 'text', bandId: 'b', x: 0, y: 0, text: '{{nama}}', fontSize: 9 },
  ],
  sample_data: { items: [{ nama: 'A' }] },
});

const a4Tpl = (): TemplateWithSample => ({
  name: 'A4',
  width_mm: 210,
  height_mm: 297,
  paper_size: 'A4',
  orientation: 'portrait',
  pagination: { enabled: true, tableElementId: 'tbl', repeatTableHeader: true },
  elements: [
    { id: 'hdr', type: 'text', x: 10, y: 10, text: 'H', printRegion: 'pageHeader' },
    {
      id: 'tbl',
      type: 'table',
      x: 10,
      y: 28,
      dataKey: 'rows',
      printRegion: 'flow',
      columns: [
        { key: 'no', title: 'No', width: 12 },
        { key: 'nama', title: 'Nama', width: 178 },
      ],
    },
    { id: 'ftr', type: 'text', x: 10, y: 285, text: '{{page}}', printRegion: 'pageFooter' },
  ],
  sample_data: { rows: [{ no: '1', nama: 'X' }] },
});

describe('detectLayoutProfile', () => {
  it('detects label, struk, and a4', () => {
    expect(detectLayoutProfile(labelTpl())).toBe('label');
    expect(detectLayoutProfile(strukTpl())).toBe('struk');
    expect(detectLayoutProfile(a4Tpl())).toBe('a4');
  });
});

describe('validateLayoutPrintHints', () => {
  it('warns when label sets pagination', () => {
    const tpl = labelTpl();
    tpl.pagination = { enabled: true, tableElementId: 'x' };
    const hints = validateLayoutPrintHints(tpl, 'label');
    expect(hints.some((h) => h.includes('pagination is not used'))).toBe(true);
  });

  it('warns when struk disables auto_height', () => {
    const tpl = strukTpl();
    tpl.auto_height = false;
    const hints = validateLayoutPrintHints(tpl, 'struk');
    expect(hints.some((h) => h.includes('auto_height should be true'))).toBe(true);
  });

  it('warns when a4 flow has no pagination', () => {
    const tpl = a4Tpl();
    tpl.pagination = { enabled: false };
    const hints = validateLayoutPrintHints(tpl, 'a4');
    expect(hints.some((h) => h.includes('pagination.enabled should be true'))).toBe(true);
  });
});

describe('validateLayout profile field', () => {
  it('returns profile on valid templates', () => {
    expect(validateLayout(labelTpl()).profile).toBe('label');
    expect(validateLayout(strukTpl()).profile).toBe('struk');
    expect(validateLayout(a4Tpl()).profile).toBe('a4');
  });

  it('resolves band row tokens in sample_data', () => {
    const result = validateLayout(strukTpl());
    expect(result.ok).toBe(true);
    expect(result.warnings.some((w) => w.includes('{{nama}}') && w.includes('items'))).toBe(false);
  });
});
