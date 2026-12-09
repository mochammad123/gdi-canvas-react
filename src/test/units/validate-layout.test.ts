import { describe, expect, it } from 'vitest';
import { parseTemplateStructure, validateLayout } from '../../pages/label-designer/utils/validate-layout';
import type { TemplateWithSample } from '../../pages/label-designer/utils/validate-layout';

const baseTemplate = (): TemplateWithSample => ({
  name: 'Test',
  width_mm: 80,
  height_mm: 30,
  elements: [
    { id: 'el_1', type: 'text', x: 2, y: 2, text: 'Hello' },
    { id: 'el_2', type: 'barcode', x: 10, y: 10, width: 30, height: 8, text: '{{kode}}' },
  ],
  sample_data: { kode: 'ABC' },
});

describe('parseTemplateStructure', () => {
  it('accepts valid minimal shape', () => {
    const result = parseTemplateStructure(baseTemplate());
    expect(result.ok).toBe(true);
  });

  it('rejects missing elements array', () => {
    const result = parseTemplateStructure({ width_mm: 80, height_mm: 30 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain('elements must be an array');
    }
  });
});

describe('validateLayout', () => {
  it('passes for valid template', () => {
    const result = validateLayout(baseTemplate());
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('errors on duplicate element ids', () => {
    const tpl = baseTemplate();
    tpl.elements.push({ id: 'el_1', type: 'line', x: 0, y: 0, width: 10 });
    const result = validateLayout(tpl);
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes('Duplicate'))).toBe(true);
  });

  it('warns when merge token missing from sample_data', () => {
    const tpl = baseTemplate();
    tpl.elements[0].text = '{{missing_key}}';
    const result = validateLayout(tpl);
    expect(result.ok).toBe(true);
    expect(result.warnings.some((w) => w.includes('missing_key'))).toBe(true);
  });

  it('warns when barcode has no explicit size', () => {
    const tpl = baseTemplate();
    tpl.elements = [{ id: 'bc', type: 'barcode', x: 1, y: 1, text: 'X' }];
    delete tpl.sample_data;
    const result = validateLayout(tpl);
    expect(result.warnings.some((w) => w.includes('Barcode'))).toBe(true);
  });
});
