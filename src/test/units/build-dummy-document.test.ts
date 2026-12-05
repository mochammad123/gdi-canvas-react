import { describe, expect, it } from 'vitest';
import { buildDummyDocument } from '../../pages/label-designer/utils/build-dummy-document';
import type { LabelTemplate } from '../../pages/label-designer/types';

describe('buildDummyDocument', () => {
  it('fills flat label tokens', () => {
    const template: LabelTemplate = {
      name: 'flat',
      width_mm: 80,
      height_mm: 30,
      elements: [
        { id: 't1', type: 'text', x: 1, y: 1, text: '{{roll_induk}}' },
        { id: 't2', type: 'text', x: 1, y: 5, text: '{{nama_kain}}' },
      ],
    };
    const doc = buildDummyDocument(template);
    expect(doc.roll_induk).toContain('roll_induk');
    expect(doc.nama_kain).toContain('nama_kain');
    expect(doc.page).toBeUndefined();
  });

  it('builds band loop rows', () => {
    const template: LabelTemplate = {
      name: 'band',
      width_mm: 80,
      height_mm: 40,
      elements: [
        { id: 'b1', type: 'band', x: 0, y: 10, width: 80, height: 8, dataKey: 'items' },
        { id: 't1', type: 'text', x: 2, y: 11, text: '{{kain}}', bandId: 'b1' },
      ],
    };
    const doc = buildDummyDocument(template);
    const items = doc.items as Record<string, unknown>[];
    expect(items).toHaveLength(3);
    expect(items[0].kain).toBeTruthy();
  });

  it('builds pagination table rows', () => {
    const template: LabelTemplate = {
      name: 'a4',
      width_mm: 210,
      height_mm: 297,
      paper_size: 'A4',
      pagination: { enabled: true, tableElementId: 'tbl1' },
      elements: [
        {
          id: 'tbl1',
          type: 'table',
          x: 10,
          y: 40,
          width: 190,
          dataKey: 'lines',
          columns: [
            { key: 'sku', title: 'SKU', width: 40 },
            { key: 'qty', title: 'Qty', width: 20 },
          ],
        },
      ],
    };
    const doc = buildDummyDocument(template);
    const rows = doc.lines as Record<string, unknown>[];
    expect(rows.length).toBeGreaterThanOrEqual(20);
    expect(rows[0].sku).toContain('sku');
  });
});
