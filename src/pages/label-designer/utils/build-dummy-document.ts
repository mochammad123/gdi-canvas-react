import { LabelElement, LabelTemplate, TokenData } from '../types';
import { paginationActive } from './pagination';
import { resolvePaginationFlowTarget } from './pagination-band';

const PAGE_TOKEN_KEYS = new Set(['page', 'page_number', 'page_count', 'page_total']);
const TOKEN_RE = /\{\{(\w+)\}\}/g;

const sampleValue = (key: string, index = 1): string => {
  const lower = key.toLowerCase();
  if (lower.includes('tgl') || lower.includes('date')) return '12/4/2026';
  if (lower.includes('harga') || lower.includes('total') || lower.includes('rp')) return `Rp ${(index * 250_000).toLocaleString('id-ID')}`;
  if (lower.includes('qty') || lower.includes('jml')) return String(index);
  return `${key} contoh ${index}`;
};

const collectTokensFromString = (str: string | undefined, into: Set<string>): void => {
  if (!str) return;
  let m: RegExpExecArray | null;
  const re = new RegExp(TOKEN_RE.source, 'g');
  while ((m = re.exec(str))) {
    const key = m[1];
    if (!PAGE_TOKEN_KEYS.has(key)) into.add(key);
  }
};

const collectTokensFromElement = (el: LabelElement, into: Set<string>): void => {
  collectTokensFromString(el.text, into);
  collectTokensFromString(el.src, into);
  if (el.type === 'barcode' && el.text) collectTokensFromString(el.text, into);
  el.columns?.forEach((c) => into.add(c.key));
};

const objectFromKeys = (keys: Iterable<string>, index = 1): TokenData => Object.fromEntries([...keys].map((k) => [k, sampleValue(k, index)]));

const scanTemplateTokens = (template: LabelTemplate): Set<string> => {
  const keys = new Set<string>();
  template.elements.forEach((el) => collectTokensFromElement(el, keys));
  return keys;
};

const bandChildElements = (template: LabelTemplate, band: LabelElement): LabelElement[] =>
  template.elements.filter(
    (el) => el.id !== band.id && el.type !== 'band' && (el.bandId === band.id || (el.y >= band.y && el.y < band.y + (band.height ?? 8)))
  );

const buildPaginationTableRows = (table: LabelElement, rowCount: number): TokenData[] => {
  const keys = table.columns?.map((c) => c.key) ?? ['col'];
  return Array.from({ length: rowCount }, (_, i) => Object.fromEntries(keys.map((k) => [k, `${k} baris ${i + 1}`])));
};

const buildBandPaginationDoc = (template: LabelTemplate, flow: NonNullable<ReturnType<typeof resolvePaginationFlowTarget>>): TokenData => {
  const band = flow.anchor;
  const table = flow.detailTable;
  const bandKey = band.dataKey ?? 'items';
  const detailKey = table.dataKey ?? 'data';
  const detailCols = table.columns?.map((c) => c.key) ?? ['col'];

  const rootKeys = scanTemplateTokens(template);
  bandChildElements(template, band).forEach((ch) => collectTokensFromElement(ch, rootKeys));
  rootKeys.delete(bandKey);
  rootKeys.delete(detailKey);
  detailCols.forEach((k) => rootKeys.delete(k));

  const headerKeys = new Set<string>();
  flow.bandHeaderChildren.forEach((ch) => collectTokensFromElement(ch, headerKeys));

  const items: TokenData[] = [1, 2].map((itemIdx) => {
    const item: TokenData = objectFromKeys(headerKeys, itemIdx);
    item[detailKey] = [1, 2].map((rowIdx) => Object.fromEntries(detailCols.map((k) => [k, `${k} ${itemIdx}-${rowIdx}`])));
    return item;
  });

  return {
    ...objectFromKeys(rootKeys),
    nama_pengaju: 'Ando',
    keterangan: 'contoh formulir (dummy)',
    tgl_cetak: '12/4/2026',
    [bandKey]: items,
  };
};

const buildLoopBandDoc = (template: LabelTemplate, band: LabelElement): TokenData => {
  const bandKey = band.dataKey ?? 'data';
  const childKeys = new Set<string>();
  bandChildElements(template, band).forEach((ch) => collectTokensFromElement(ch, childKeys));

  const rootKeys = scanTemplateTokens(template);
  rootKeys.delete(bandKey);
  childKeys.forEach((k) => rootKeys.delete(k));

  const rows: TokenData[] = [1, 2, 3].map((i) => objectFromKeys(childKeys.size ? childKeys : new Set(['kain', 'qty', 'harga']), i));

  return {
    ...objectFromKeys(rootKeys),
    [bandKey]: rows,
  };
};

const buildRootTableDoc = (template: LabelTemplate, table: LabelElement): TokenData => {
  const dataKey = table.dataKey ?? 'data';
  const rootKeys = scanTemplateTokens(template);
  rootKeys.delete(dataKey);
  table.columns?.forEach((c) => rootKeys.delete(c.key));

  return {
    ...objectFromKeys(rootKeys),
    [dataKey]: buildPaginationTableRows(table, 3),
  };
};

/** Satu objek data dokumen untuk preview tray / cetak tes (selaras dengan engine). */
export const buildDummyDocument = (template: LabelTemplate): TokenData => {
  const flowTarget = resolvePaginationFlowTarget(template);
  if (paginationActive(template) && flowTarget) {
    if (flowTarget.kind === 'band') {
      return buildBandPaginationDoc(template, flowTarget);
    }
    const dataKey = flowTarget.detailTable.dataKey ?? 'data';
    return {
      ...objectFromKeys(scanTemplateTokens(template)),
      [dataKey]: buildPaginationTableRows(flowTarget.detailTable, 35),
    };
  }

  const loopBand = template.elements.find((el) => el.type === 'band');
  const tables = template.elements.filter((el) => el.type === 'table');

  if (loopBand && !paginationActive(template)) {
    return buildLoopBandDoc(template, loopBand);
  }

  if (tables.length === 1 && !loopBand) {
    return buildRootTableDoc(template, tables[0]);
  }

  return objectFromKeys(scanTemplateTokens(template));
};
