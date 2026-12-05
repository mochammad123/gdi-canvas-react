import { LabelElement, LabelTemplate, PrintRegion, TokenData } from '../types';
import type { PagePlan, PaginationLayout } from './pagination';
import { planPages, tableStartYForPage } from './pagination';

const SAFETY_PADDING_MM = 2;
import { getElementBoundsMm } from './bounds';
import { bandDesignHeight, collectBandChildren } from './band-children';

export { collectBandChildren } from './band-children';

export type PaginationFlowTarget = {
  kind: 'table' | 'band';
  anchor: LabelElement;
  detailTable: LabelElement;
  bandHeaderChildren: LabelElement[];
};

export const resolvePrintRegionsForFlow = (template: LabelTemplate, flow: PaginationFlowTarget): Record<string, PrintRegion | ''> => {
  const regions: Record<string, PrintRegion | ''> = {};
  const anchor = flow.anchor;
  const bandChildIds = new Set<string>();
  if (flow.kind === 'band') {
    collectBandChildren(template, anchor).forEach((ch) => bandChildIds.add(ch.id));
  }

  let footerTop = template.height_mm - 12;
  let lastTop = footerTop - 40;
  for (const el of template.elements) {
    if (el.printRegion === 'pageFooter' && el.y < footerTop) footerTop = el.y;
    if (el.printRegion === 'lastPageOnly' && el.y < lastTop) lastTop = el.y;
  }
  if (lastTop < anchor.y + 20) lastTop = anchor.y + 20;

  for (const el of template.elements) {
    if (bandChildIds.has(el.id)) {
      regions[el.id] = '';
      continue;
    }
    if (el.id === anchor.id) {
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
    } else if (el.y < anchor.y + 0.5) {
      regions[el.id] = 'pageHeader';
    } else if (el.y > anchor.y + 0.5) {
      regions[el.id] = 'lastPageOnly';
    }
  }
  return regions;
};

export const resolvePaginationFlowTarget = (template: LabelTemplate): PaginationFlowTarget | null => {
  const targetId = template.pagination?.tableElementId?.trim();
  const tables = template.elements.filter((el) => el.type === 'table');
  const bands = template.elements.filter((el) => el.type === 'band');

  let anchor: LabelElement | undefined;
  if (targetId) {
    anchor = template.elements.find((el) => el.id === targetId);
  } else if (tables.length + bands.length === 1) {
    anchor = tables[0] ?? bands[0];
  }

  if (!anchor) return null;

  if (anchor.type === 'table') {
    return { kind: 'table', anchor, detailTable: anchor, bandHeaderChildren: [] };
  }

  if (anchor.type !== 'band') return null;
  const children = collectBandChildren(template, anchor);
  const headerKids: LabelElement[] = [];
  let detail: LabelElement | undefined;
  for (const ch of children) {
    if (ch.type === 'table') {
      if (detail) return null;
      detail = ch;
    } else {
      headerKids.push(ch);
    }
  }
  if (!detail) return null;
  return { kind: 'band', anchor, detailTable: detail, bandHeaderChildren: headerKids };
};

const FLOW_SEG = {
  itemHeader: 'itemHeader',
  tableHeader: 'tableHeader',
  tableRow: 'tableRow',
  itemGap: 'itemGap',
} as const;

type FlowSegment = {
  kind: (typeof FLOW_SEG)[keyof typeof FLOW_SEG];
  itemIndex: number;
  rowIndex: number;
  heightMm: number;
};

const tableColumnHeaderMm = (table: LabelElement): number => {
  const rowHeight = table.rowHeight ?? 5.5;
  if (table.showHeader === false || !table.columns?.length) return 0;
  return table.fullBorder ? rowHeight : rowHeight + 1;
};

const measureRowMm = (table: LabelElement, _row: TokenData): number => {
  const base = table.rowHeight ?? 5.5;
  return base;
};

const measureItemHeaderMm = (band: LabelElement, children: LabelElement[]): number => {
  if (!children.length) return 0;
  let maxBottom = 0;
  for (const ch of children) {
    const rel = ch.y - band.y + (ch.height ?? (ch.fontSize ?? 10) * 0.75 * 0.352778 * 1.3);
    if (rel > maxBottom) maxBottom = rel;
  }
  return maxBottom;
};

const bandItemHeaderSectionMm = (flow: PaginationFlowTarget): number => {
  const band = flow.anchor;
  const table = flow.detailTable;
  const hdr = measureItemHeaderMm(band, flow.bandHeaderChildren);
  const tableTopRel = Math.max(0, table.y - band.y);
  const section = Math.max(hdr, tableTopRel);
  return section >= 0.5 ? section : 4;
};

const nestedRows = (item: TokenData, key: string): TokenData[] => {
  const raw = item[key];
  if (!Array.isArray(raw)) return [];
  return raw as TokenData[];
};

export const buildFlowSegments = (
  flow: PaginationFlowTarget,
  doc: TokenData,
  measureRow: (table: LabelElement, row: TokenData) => number
): FlowSegment[] => {
  if (flow.kind !== 'band') return [];
  const band = flow.anchor;
  const table = flow.detailTable;
  const bandKey = band.dataKey ?? 'data';
  const detailKey = table.dataKey ?? 'data';
  const items = (doc[bandKey] as TokenData[]) ?? [];
  const hdrH = tableColumnHeaderMm(table);
  const segments: FlowSegment[] = [];

  const itemGapMm = band.itemGapMm && band.itemGapMm > 0 ? band.itemGapMm : 0;
  const itemHeaderSectionMm = bandItemHeaderSectionMm(flow);

  items.forEach((item, itemIndex) => {
    segments.push({
      kind: FLOW_SEG.itemHeader,
      itemIndex,
      rowIndex: -1,
      heightMm: itemHeaderSectionMm,
    });
    segments.push({
      kind: FLOW_SEG.tableHeader,
      itemIndex,
      rowIndex: -1,
      heightMm: hdrH,
    });
    nestedRows(item, detailKey).forEach((row, rowIndex) => {
      segments.push({
        kind: FLOW_SEG.tableRow,
        itemIndex,
        rowIndex,
        heightMm: measureRow(table, row),
      });
    });
    if (itemIndex < items.length - 1 && itemGapMm > 0) {
      segments.push({
        kind: FLOW_SEG.itemGap,
        itemIndex,
        rowIndex: -1,
        heightMm: itemGapMm,
      });
    }
  });
  return segments;
};

const bandPageAvail = (layout: PaginationLayout, tableStartY: number, isFirstPage: boolean, isLastPage: boolean): number => {
  let bottom = layout.footerTopY;
  if (isLastPage) {
    bottom = layout.footerTopY - layout.tailBlockHeightMm - layout.tailGapFromTableMm;
    if (bottom < tableStartY + 1) bottom = tableStartY + 1;
  }
  if (isFirstPage && layout.firstPageReservedTop > 0 && layout.firstPageReservedTop < bottom) {
    bottom = layout.firstPageReservedTop;
  }
  return Math.max(1, bottom - tableStartY - layout.safetyPaddingMm);
};

export const planBandFlowPages = (
  template: LabelTemplate,
  layout: PaginationLayout,
  segments: FlowSegment[],
  repeatTableHeader: boolean,
  detailTable: LabelElement
): PagePlan[] => {
  if (!segments.length) {
    return [
      {
        pageIndex: 0,
        pageCount: 1,
        tableRowStart: 0,
        tableRowEnd: 0,
        tableStartY: layout.firstPageTableStartY,
        isLastPage: true,
        flowBandMode: true,
        flowSegmentStart: 0,
        flowSegmentEnd: 0,
      },
    ];
  }
  const hdrMm = tableColumnHeaderMm(detailTable);
  const sumSeg = (from: number, to: number) => segments.slice(from, to).reduce((s, seg) => s + seg.heightMm, 0);

  const plans: PagePlan[] = [];
  let segIdx = 0;
  while (segIdx < segments.length) {
    const isFirstPage = plans.length === 0;
    const tableStartY = tableStartYForPage(layout, isFirstPage);
    const remainH = sumSeg(segIdx, segments.length);
    const availLast = bandPageAvail(layout, tableStartY, isFirstPage, true);
    let avail = bandPageAvail(layout, tableStartY, isFirstPage, false);
    let tailOnPage = remainH <= availLast + 1e-6;
    if (tailOnPage) avail = availLast;

    const start = segIdx;
    let used = 0;
    if (segments[segIdx]?.kind === FLOW_SEG.tableRow && repeatTableHeader && hdrMm > 0) {
      used = hdrMm;
    }
    while (segIdx < segments.length) {
      const h = segments[segIdx].heightMm;
      if (used > 0 && used + h > avail + 1e-6) break;
      if (used === 0 && h > avail) {
        segIdx += 1;
        break;
      }
      const restAfter = sumSeg(segIdx + 1, segments.length);
      if (!tailOnPage && remainH > availLast + 1e-6 && restAfter <= 1e-6) break;
      used += h;
      segIdx += 1;
    }
    if (start === segIdx) segIdx += 1;
    plans.push({
      pageIndex: plans.length,
      pageCount: 0,
      tableRowStart: 0,
      tableRowEnd: 0,
      tableStartY,
      isLastPage: false,
      flowBandMode: true,
      flowSegmentStart: start,
      flowSegmentEnd: segIdx,
    });
  }
  const count = plans.length;
  return plans.map((p, i) => ({ ...p, pageIndex: i, pageCount: count, isLastPage: i === count - 1 }));
};

export const estimateBandFlowEndY = (
  flow: PaginationFlowTarget,
  segments: FlowSegment[],
  doc: TokenData,
  startY: number,
  segStart: number,
  segEnd: number,
  repeatTableHeader: boolean,
  renderItemHeader: (item: TokenData, y: number) => void,
  renderTableHeader: (y: number) => number,
  renderTableRow: (row: TokenData, y: number) => number
): number => {
  const bandKey = flow.anchor.dataKey ?? 'data';
  const detailKey = flow.detailTable.dataKey ?? 'data';
  const items = (doc[bandKey] as TokenData[]) ?? [];
  let curY = startY;
  if (segStart < segments.length && segments[segStart].kind === FLOW_SEG.tableRow && repeatTableHeader) {
    curY = renderTableHeader(curY);
  }
  for (let i = segStart; i < segEnd && i < segments.length; i++) {
    const seg = segments[i];
    const item = items[seg.itemIndex];
    if (!item) continue;
    if (seg.kind === FLOW_SEG.itemHeader) {
      renderItemHeader(item, curY);
      curY += seg.heightMm;
    } else if (seg.kind === FLOW_SEG.tableHeader) {
      curY = renderTableHeader(curY);
    } else if (seg.kind === FLOW_SEG.tableRow) {
      const rows = nestedRows(item, detailKey);
      const row = rows[seg.rowIndex];
      if (row) curY = renderTableRow(row, curY);
    }
  }
  return curY;
};

export const buildBandPaginationLayout = (
  template: LabelTemplate,
  flow: PaginationFlowTarget,
  regions: Record<string, import('../types').PrintRegion | ''>
): PaginationLayout => {
  const anchor = flow.anchor;
  const layout = {
    firstPageTableStartY: anchor.y,
    continuationTableStartY: anchor.y,
    tableColumnHeaderMm: flow.kind === 'band' ? 0 : tableColumnHeaderMm(flow.detailTable),
    footerTopY: template.height_mm - 10,
    tailAnchorY: 0,
    tailGapFromTableMm: 0,
    tailBlockHeightMm: 0,
    firstPageReservedTop: 0,
    safetyPaddingMm: SAFETY_PADDING_MM,
  } as PaginationLayout;

  let topMargin = anchor.y;
  for (const el of template.elements) {
    if (el.id === anchor.id || el.y >= anchor.y - 0.5) continue;
    if (regions[el.id] === '') continue;
    if (el.y < topMargin) topMargin = el.y;
    if (regions[el.id] === 'pageHeader') {
      const bottom = getElementBoundsMm(el).bottom;
      layout.continuationTableStartY = Math.max(layout.continuationTableStartY, bottom + 0.5);
    }
  }
  if (layout.continuationTableStartY === anchor.y) {
    layout.continuationTableStartY = topMargin;
  }

  for (const el of template.elements) {
    const r = regions[el.id];
    if (r === 'pageFooter' && el.y < layout.footerTopY) layout.footerTopY = el.y;
    if (r === 'firstPageOnly' && el.y > anchor.y + 0.5) {
      if (!layout.firstPageReservedTop || el.y < layout.firstPageReservedTop) {
        layout.firstPageReservedTop = el.y;
      }
    }
  }

  let tailAnchor = 0;
  let tailBottom = 0;
  let hasTail = false;
  for (const el of template.elements) {
    if (regions[el.id] !== 'lastPageOnly') continue;
    if (!hasTail || el.y < tailAnchor) {
      tailAnchor = el.y;
      hasTail = true;
    }
    const bottom = getElementBoundsMm(el).bottom;
    if (bottom > tailBottom) tailBottom = bottom;
  }
  if (hasTail) {
    layout.tailAnchorY = tailAnchor;
    layout.tailBlockHeightMm = tailBottom - tailAnchor + layout.safetyPaddingMm;
    const flowBottom = flow.kind === 'band' ? flow.anchor.y + bandDesignHeight(flow.anchor) : getElementBoundsMm(flow.detailTable).bottom;
    const gap = tailAnchor - flowBottom;
    if (gap > 0) layout.tailGapFromTableMm = gap;
  }
  return layout;
};

export const planPagesForDocument = (template: LabelTemplate, doc: TokenData, repeatHdr: boolean): PagePlan[] => {
  const flow = resolvePaginationFlowTarget(template);
  if (!flow) return [];
  if (flow.kind === 'band') {
    const regions = resolvePrintRegionsForFlow(template, flow);
    const layout = buildBandPaginationLayout(template, flow, regions);
    const segments = buildFlowSegments(flow, doc, measureRowMm);
    return planBandFlowPages(template, layout, segments, repeatHdr, flow.detailTable);
  }
  const dataKey = flow.detailTable.dataKey ?? 'data';
  const raw = doc[dataKey];
  const rows = Array.isArray(raw) ? (raw as TokenData[]) : [];
  return planPages(template, rows);
};

export const FORMULIR_SAMPLE_DOC: TokenData = {
  nama_pengaju: 'Ando',
  keterangan: 'untuk kebutuhan kantor',
  tgl_cetak: '12/4/2026',
  items: [
    {
      nama_barang: 'Meja Meeting',
      merk_barang: '-',
      kode_barang: 'CT6110-00-2412-68',
      jmlbrg: '1 unit',
      penawaran: [
        {
          merk_barang: 'HIGH POINT',
          kode_barang: 'CT6110-00-2412-68',
          status_supplier: 'PKP',
          supplier: 'PT. BINMA ANUGERAH',
          pengiriman: 'LANGSUNG',
          stok: '1 unit',
          acc: '',
        },
      ],
    },
    {
      nama_barang: 'Handphone',
      merk_barang: 'Samsung',
      kode_barang: '-',
      jmlbrg: '1 unit',
      penawaran: [
        {
          merk_barang: 'Samsung',
          kode_barang: '-',
          status_supplier: 'PKP',
          supplier: 'ERAFONE',
          pengiriman: 'LANGSUNG',
          stok: '1 unit',
          acc: '',
        },
      ],
    },
  ],
};
