import { TokenData } from '../types';

export type PageTokenContext = {
  page: number;
  pageCount: number;
};

const PAGE_KEYS: Record<string, (ctx: PageTokenContext) => string> = {
  page: (c) => String(c.page),
  page_number: (c) => String(c.page),
  page_count: (c) => String(c.pageCount),
  page_total: (c) => String(c.pageCount),
};

/** Mengganti {{key}} dari data payload dan token halaman (page, page_count, …). */
export const formatMergeTokens = (str: string, data?: TokenData, pageCtx?: PageTokenContext): string => {
  if (!str) return '';
  let res = str;
  if (pageCtx) {
    for (const [key, fn] of Object.entries(PAGE_KEYS)) {
      res = res.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), fn(pageCtx));
    }
  }
  if (!data) return res;
  for (const [k, v] of Object.entries(data)) {
    if (v === null || v === undefined) continue;
    res = res.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
  }
  return res;
};
