import { LabelElement, LabelTemplate, PrintRegion, TokenData } from '../types';
import { getElementBoundsMm } from './bounds';

export type PagePlan = {
  pageIndex: number;
  pageCount: number;
  tableRowStart: number;
  tableRowEnd: number;
  tableStartY: number;
  isLastPage: boolean;
  flowBandMode?: boolean;
  flowSegmentStart?: number;
  flowSegmentEnd?: number;
};

const SAFETY_PADDING_MM = 2;
const CONTINUATION_HEADER_GAP_MM = 0.5;

export type PaginationLayout = {
  firstPageTableStartY: number;
  continuationTableStartY: number;
  tableColumnHeaderMm: number;
  footerTopY: number;
  tailAnchorY: number;
  /** Jarak desain bottom kotak tabel → Y teratas lastPageOnly (mm). */
  tailGapFromTableMm: number;
  tailBlockHeightMm: number;
  firstPageReservedTop: number;
  safetyPaddingMm: number;
};

export const isA4Template = (template: LabelTemplate): boolean => {
  if (template.paper_size?.toUpperCase() === 'A4') return true;
  const w = template.width_mm;
  const h = template.height_mm;
  return (w === 297 && h === 210) || (w === 210 && h === 297);
};

export const paginationActive = (template: LabelTemplate): boolean => isA4Template(template) && !!template.pagination?.enabled;

const resolveTableElement = (template: LabelTemplate): LabelElement | null => {
  const targetId = template.pagination?.tableElementId?.trim();
  const tables = template.elements.filter((el) => el.type === 'table');
  if (targetId) {
    return tables.find((t) => t.id === targetId) ?? null;
  }
  if (tables.length === 1) return tables[0];
  return null;
};

export const resolvePrintRegions = (template: LabelTemplate, tableEl: LabelElement): Record<string, PrintRegion | ''> => {
  const regions: Record<string, PrintRegion | ''> = {};
  let footerTop = template.height_mm;
  let lastTop = template.height_mm;
  let hasFooter = false;
  let hasLast = false;

  for (const el of template.elements) {
    if (el.printRegion === 'pageFooter' && (!hasFooter || el.y < footerTop)) {
      footerTop = el.y;
      hasFooter = true;
    }
    if (el.printRegion === 'lastPageOnly' && (!hasLast || el.y < lastTop)) {
      lastTop = el.y;
      hasLast = true;
    }
  }
  if (!hasFooter) footerTop = template.height_mm - 10;
  if (!hasLast) lastTop = footerTop - 40;

  for (const el of template.elements) {
    if (el.id === tableEl.id) {
      regions[el.id] = 'flow';
      continue;
    }
    if (el.printRegion) {
      regions[el.id] = el.printRegion;
      continue;
    }
    if (el.type === 'band') {
      regions[el.id] = '';
      continue;
    }
    if (el.y >= footerTop - 0.5) {
      regions[el.id] = 'pageFooter';
    } else if (el.y >= lastTop - 0.5) {
      regions[el.id] = 'lastPageOnly';
    } else if (el.y < tableEl.y + 0.5) {
      regions[el.id] = 'pageHeader';
    } else {
      regions[el.id] = 'lastPageOnly';
    }
  }
  return regions;
};

const tableColumnHeaderMm = (table: LabelElement): number => {
  const rowHeight = table.rowHeight ?? 5.5;
  if (table.showHeader === false || !table.columns?.length) return 0;
  return table.fullBorder ? rowHeight : rowHeight + 1;
};

const computeContinuationTableStartY = (template: LabelTemplate, tableEl: LabelElement, regions: Record<string, PrintRegion | ''>): number => {
  let repeatingBottom = 0;
  let hasRepeating = false;
  let topMargin = tableEl.y;
  for (const el of template.elements) {
    if (el.id === tableEl.id || el.y >= tableEl.y - 0.5) continue;
    if (el.y < topMargin) topMargin = el.y;
    if (regions[el.id] === 'pageHeader') {
      hasRepeating = true;
      const bottom = getElementBoundsMm(el).bottom;
      if (bottom > repeatingBottom) repeatingBottom = bottom;
    }
  }
  if (hasRepeating) return repeatingBottom + CONTINUATION_HEADER_GAP_MM;
  return topMargin;
};

/** Mirrors Go buildPaginationLayout — keep in sync with regions.go */
export const buildPaginationLayout = (
  template: LabelTemplate,
  tableEl: LabelElement,
  regions: Record<string, PrintRegion | ''>
): PaginationLayout => {
  const layout: PaginationLayout = {
    firstPageTableStartY: tableEl.y,
    continuationTableStartY: computeContinuationTableStartY(template, tableEl, regions),
    tableColumnHeaderMm: tableColumnHeaderMm(tableEl),
    footerTopY: template.height_mm - 10,
    tailAnchorY: 0,
    tailGapFromTableMm: 0,
    tailBlockHeightMm: 0,
    firstPageReservedTop: 0,
    safetyPaddingMm: SAFETY_PADDING_MM,
  };

  let tailAnchor = 0;
  let tailBottom = 0;
  let hasTail = false;

  for (const el of template.elements) {
    const r = regions[el.id];
    if (r === 'pageFooter' && el.y < layout.footerTopY) layout.footerTopY = el.y;
    if (r === 'firstPageOnly' && el.y > tableEl.y + 0.5) {
      if (!layout.firstPageReservedTop || el.y < layout.firstPageReservedTop) {
        layout.firstPageReservedTop = el.y;
      }
    }
    if (r === 'lastPageOnly') {
      if (!hasTail || el.y < tailAnchor) {
        tailAnchor = el.y;
        hasTail = true;
      }
      const bottom = getElementBoundsMm(el).bottom;
      if (bottom > tailBottom) tailBottom = bottom;
    }
  }

  if (hasTail) {
    layout.tailAnchorY = tailAnchor;
    layout.tailBlockHeightMm = tailBottom - tailAnchor + layout.safetyPaddingMm;
    const tableBottom = getElementBoundsMm(tableEl).bottom;
    const gap = tailAnchor - tableBottom;
    if (gap > 0) layout.tailGapFromTableMm = gap;
  }
  return layout;
};

export const tableStartYForPage = (layout: PaginationLayout, isFirstPage: boolean): number =>
  isFirstPage ? layout.firstPageTableStartY : layout.continuationTableStartY;

const tableAvailableMm = (layout: PaginationLayout, tableStartY: number, isFirstPage: boolean, isLastPage: boolean): number => {
  let bottom = layout.footerTopY;
  if (isLastPage) {
    bottom = layout.footerTopY - layout.tailBlockHeightMm - layout.tailGapFromTableMm;
    if (bottom < tableStartY + layout.tableColumnHeaderMm + 1) {
      bottom = tableStartY + layout.tableColumnHeaderMm + 1;
    }
  }
  if (isFirstPage && layout.firstPageReservedTop > 0 && layout.firstPageReservedTop < bottom) {
    bottom = layout.firstPageReservedTop;
  }
  const avail = bottom - tableStartY - layout.tableColumnHeaderMm - layout.safetyPaddingMm;
  return Math.max(1, avail);
};

const tablePageAvailForChunk = (
  layout: PaginationLayout,
  tableStartY: number,
  isFirstPage: boolean,
  remainH: number
): { avail: number; tailOnThisPage: boolean } => {
  const availFull = tableAvailableMm(layout, tableStartY, isFirstPage, false);
  const availLast = tableAvailableMm(layout, tableStartY, isFirstPage, true);
  if (remainH <= availLast + 1e-6) {
    return { avail: availLast, tailOnThisPage: true };
  }
  return { avail: availFull, tailOnThisPage: false };
};

const measureRowMm = (table: LabelElement, row: TokenData): number => {
  const base = table.rowHeight ?? 5.5;
  if (!table.autoRowHeight) {
    let max = base;
    for (const col of table.columns ?? []) {
      if (col.cellShapeHeight && col.cellShapeHeight + 2 * (table.cellPadding ?? 1) > max) {
        max = col.cellShapeHeight + 2 * (table.cellPadding ?? 1);
      }
    }
    return max;
  }
  let maxH = base;
  const fontMm = (table.fontSize ?? 9) * 0.75 * 0.352778 * 1.3;
  for (const col of table.columns ?? []) {
    if (col.cellShape) {
      const shapeH = col.cellShapeHeight ?? base;
      if (shapeH + 2 * (table.cellPadding ?? 1) > maxH) maxH = shapeH + 2 * (table.cellPadding ?? 1);
      continue;
    }
    const val = String(row[col.key] ?? '');
    if (!val) continue;
    const wCol = col.width || 20;
    const charsPerLine = Math.max(1, Math.floor(wCol / (fontMm * 0.55)));
    const lines = Math.ceil(val.length / charsPerLine);
    const needed = lines * fontMm;
    if (needed > maxH) maxH = needed;
  }
  return maxH;
};

const sumRowHeights = (table: LabelElement, rows: TokenData[]): number => rows.reduce((sum, row) => sum + measureRowMm(table, row), 0);

/** Estimate table bottom Y after drawing a slice (preview tail positioning). */
export const estimateTableSliceEndY = (table: LabelElement, rows: TokenData[], startY: number, showHeader: boolean): number => {
  let y = startY;
  if (showHeader && table.showHeader !== false && table.columns?.length) {
    y += tableColumnHeaderMm(table);
  }
  for (const row of rows) {
    y += measureRowMm(table, row);
  }
  return y;
};

export const planPages = (template: LabelTemplate, rows: TokenData[]): PagePlan[] => {
  if (!paginationActive(template)) {
    return [
      {
        pageIndex: 0,
        pageCount: 1,
        tableRowStart: 0,
        tableRowEnd: rows.length,
        tableStartY: resolveTableElement(template)?.y ?? 0,
        isLastPage: true,
      },
    ];
  }
  const table = resolveTableElement(template);
  if (!table) {
    return [
      {
        pageIndex: 0,
        pageCount: 1,
        tableRowStart: 0,
        tableRowEnd: rows.length,
        tableStartY: 0,
        isLastPage: true,
      },
    ];
  }
  const regions = resolvePrintRegions(template, table);
  const layout = buildPaginationLayout(template, table, regions);
  if (rows.length === 0) {
    return [
      {
        pageIndex: 0,
        pageCount: 1,
        tableRowStart: 0,
        tableRowEnd: 0,
        tableStartY: layout.firstPageTableStartY,
        isLastPage: true,
      },
    ];
  }

  const plans: PagePlan[] = [];
  let rowIdx = 0;
  while (rowIdx < rows.length) {
    const isFirstPage = plans.length === 0;
    const tableStartY = tableStartYForPage(layout, isFirstPage);
    const remaining = rows.slice(rowIdx);
    const remainH = sumRowHeights(table, remaining);
    const { avail, tailOnThisPage } = tablePageAvailForChunk(layout, tableStartY, isFirstPage, remainH);
    const availLast = tableAvailableMm(layout, tableStartY, isFirstPage, true);
    const start = rowIdx;
    let used = 0;
    while (rowIdx < rows.length) {
      const h = measureRowMm(table, rows[rowIdx]);
      if (used > 0 && used + h > avail + 1e-6) break;
      if (used === 0 && h > avail) {
        rowIdx += 1;
        break;
      }
      if (!tailOnThisPage && remainH > availLast + 1e-6 && remainH - used - h <= 1e-6) break;
      used += h;
      rowIdx += 1;
    }
    plans.push({
      pageIndex: plans.length,
      pageCount: 0,
      tableRowStart: start,
      tableRowEnd: rowIdx,
      tableStartY,
      isLastPage: false,
    });
  }
  const count = plans.length;
  return plans.map((p, i) => ({ ...p, pageIndex: i, pageCount: count, isLastPage: i === count - 1 }));
};

export const repeatTableHeaderOnPage = (template: LabelTemplate): boolean => {
  if (!paginationActive(template)) return false;
  if (template.pagination?.repeatTableHeader === false) return false;
  return true;
};
