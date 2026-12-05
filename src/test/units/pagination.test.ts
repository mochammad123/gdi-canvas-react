import { describe, expect, it } from 'vitest';
import { LabelTemplate } from '../../pages/label-designer/types';
import { planPages, paginationActive } from '../../pages/label-designer/utils/pagination';

const baseTpl = (): LabelTemplate => ({
  name: 'Test',
  width_mm: 297,
  height_mm: 210,
  paper_size: 'A4',
  orientation: 'landscape',
  pagination: { enabled: true, tableElementId: 'tbl' },
  elements: [
    { id: 'h', type: 'text', x: 0, y: 6, printRegion: 'pageHeader', text: 'H' },
    { id: 'tbl', type: 'table', x: 10, y: 33, rowHeight: 6, showHeader: true, fullBorder: true, columns: [{ key: 'a', title: 'A', width: 50 }] },
    { id: 'sig', type: 'text', x: 0, y: 67.5, printRegion: 'lastPageOnly', text: 'Sig' },
    { id: 'f', type: 'text', x: 0, y: 199, printRegion: 'pageFooter', text: 'F' },
  ],
});

describe('planPages', () => {
  it('detects pagination active on A4', () => {
    expect(paginationActive(baseTpl())).toBe(true);
  });

  it('splits many rows into multiple pages', () => {
    const rows = Array.from({ length: 50 }, (_, i) => ({ a: `row ${i}` }));
    const plans = planPages(baseTpl(), rows);
    expect(plans.length).toBeGreaterThan(1);
    const total = plans.reduce((n, p) => n + (p.tableRowEnd - p.tableRowStart), 0);
    expect(total).toBe(50);
    expect(plans[plans.length - 1].isLastPage).toBe(true);
  });

  it('splits to multiple pages when all rows fit one sheet but tail must be reserved', () => {
    const tpl = baseTpl();
    tpl.elements = [
      {
        id: 'tbl',
        type: 'table',
        x: 10,
        y: 33,
        height: 22.2,
        rowHeight: 6,
        showHeader: true,
        fullBorder: true,
        columns: [{ key: 'a', title: 'A', width: 50 }],
      },
      { id: 'sig', type: 'text', x: 0, y: 67, printRegion: 'lastPageOnly', text: 'Sig' },
      { id: 'sig2', type: 'text', x: 0, y: 90, printRegion: 'lastPageOnly', text: 'Sig2' },
      { id: 'f', type: 'text', x: 0, y: 199, printRegion: 'pageFooter', text: 'F' },
    ];
    const rows = Array.from({ length: 25 }, (_, i) => ({ a: `row ${i}` }));
    const plans = planPages(tpl, rows);
    expect(plans.length).toBeGreaterThanOrEqual(2);
    const total = plans.reduce((n, p) => n + (p.tableRowEnd - p.tableRowStart), 0);
    expect(total).toBe(25);
    expect(plans[plans.length - 1].isLastPage).toBe(true);
    expect(plans[0].tableRowEnd - plans[0].tableRowStart).toBeGreaterThanOrEqual(20);
  });

  it('raises table on continuation pages when header is firstPageOnly', () => {
    const tpl = baseTpl();
    tpl.elements = [
      { id: 'once', type: 'text', x: 0, y: 6, printRegion: 'firstPageOnly', text: 'Once' },
      { id: 'tbl', type: 'table', x: 10, y: 33, rowHeight: 6, showHeader: true, fullBorder: true, columns: [{ key: 'a', title: 'A', width: 50 }] },
      { id: 'f', type: 'text', x: 0, y: 199, printRegion: 'pageFooter', text: 'F' },
    ];
    const rows = Array.from({ length: 60 }, (_, i) => ({ a: `row ${i}` }));
    const plans = planPages(tpl, rows);
    expect(plans.length).toBeGreaterThan(2);
    expect(plans[0].tableStartY).toBeCloseTo(33, 0);
    expect(plans[1].tableStartY).toBeLessThan(33);
    const p0 = plans[0].tableRowEnd - plans[0].tableRowStart;
    const p1 = plans[1].tableRowEnd - plans[1].tableRowStart;
    expect(p1).toBeGreaterThan(p0);
  });
});
