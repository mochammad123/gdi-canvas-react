import type { ElementType, LabelElement, LabelTemplate } from '../types';
import { collectBandChildren } from './band-children';
import { getElementBoundsMm } from './bounds';
import { isA4Template } from './pagination';

const KNOWN_TYPES = new Set<ElementType>(['text', 'barcode', 'line', 'image', 'table', 'band', 'shape']);

const PAGE_TOKENS = new Set(['page', 'page_number', 'page_count', 'page_total']);

const TOKEN_RE = /\{\{([^}]+)\}\}/g;

export type ValidateLayoutResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  profile?: LayoutProfile;
};

export type TemplateWithSample = LabelTemplate & {
  sample_data?: Record<string, unknown>;
  description?: string;
};

export type LayoutProfile = 'label' | 'struk' | 'a4' | 'custom';

export const parseTemplateStructure = (raw: unknown): { ok: true; template: TemplateWithSample } | { ok: false; errors: string[] } => {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Root must be a JSON object'] };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.width_mm === undefined || obj.width_mm === null) {
    errors.push('width_mm is required');
  }
  if (obj.height_mm === undefined || obj.height_mm === null) {
    errors.push('height_mm is required');
  }
  if (!Array.isArray(obj.elements)) {
    errors.push('elements must be an array');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, template: raw as TemplateWithSample };
};

const collectTokens = (text?: string): string[] => {
  if (!text) return [];
  const tokens: string[] = [];
  const re = new RegExp(TOKEN_RE.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    tokens.push(match[1].trim());
  }
  return tokens;
};

const collectElementTokens = (el: LabelElement): string[] => {
  const tokens = [...collectTokens(el.text), ...collectTokens(el.src)];
  if (el.columns) {
    for (const col of el.columns) {
      tokens.push(...collectTokens(col.key), ...collectTokens(col.title));
    }
  }
  return tokens;
};

const paginationEnabled = (template: LabelTemplate): boolean => {
  const p = template.pagination;
  if (p === true) return true;
  if (p && typeof p === 'object') return !!p.enabled;
  return false;
};

/** Heuristik profil kertas untuk hints cetak (bukan validasi keras). */
export const detectLayoutProfile = (template: TemplateWithSample): LayoutProfile => {
  if (isA4Template(template)) return 'a4';
  const w = Number(template.width_mm) || 0;
  if (template.auto_height && Math.abs(w - 80) < 2) return 'struk';
  if (!template.auto_height && w > 0 && w <= 120 && Number(template.height_mm) <= 120) return 'label';
  return 'custom';
};

const resolveBandForElement = (template: LabelTemplate, el: LabelElement): LabelElement | undefined => {
  if (el.bandId) {
    return template.elements.find((b) => b.id === el.bandId && b.type === 'band');
  }
  return template.elements.find((b) => b.type === 'band' && el.y >= b.y && el.y < b.y + (b.height || 8) && el.id !== b.id);
};

const sampleKeysForElement = (template: TemplateWithSample, el: LabelElement): { keys: Set<string>; context: string } => {
  const sample = template.sample_data ?? {};
  const rootKeys = new Set(Object.keys(sample));

  if (el.type === 'table' && el.dataKey?.trim() && !el.bandId) {
    const arr = sample[el.dataKey];
    if (Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object') {
      return {
        keys: new Set(Object.keys(arr[0] as Record<string, unknown>)),
        context: `sample_data["${el.dataKey}"][]`,
      };
    }
  }

  const band = resolveBandForElement(template, el);
  if (!band?.dataKey) {
    return { keys: rootKeys, context: 'sample_data root' };
  }

  const bandArr = sample[band.dataKey];
  if (!Array.isArray(bandArr) || bandArr.length === 0 || typeof bandArr[0] !== 'object') {
    return { keys: rootKeys, context: `sample_data["${band.dataKey}"][]` };
  }

  const row = bandArr[0] as Record<string, unknown>;
  if (el.type === 'table' && el.dataKey) {
    const nested = row[el.dataKey];
    if (Array.isArray(nested) && nested.length > 0 && typeof nested[0] === 'object') {
      return {
        keys: new Set(Object.keys(nested[0] as Record<string, unknown>)),
        context: `sample_data["${band.dataKey}"][].${el.dataKey}[]`,
      };
    }
  }

  return { keys: new Set(Object.keys(row)), context: `sample_data["${band.dataKey}"][]` };
};

const tableColumnWidthSum = (el: LabelElement): number => (el.columns ?? []).reduce((sum, col) => sum + (Number(col.width) || 0), 0);

export const validateLayoutPrintHints = (template: TemplateWithSample, profile: LayoutProfile): string[] => {
  const warnings: string[] = [];
  const labelW = Number(template.width_mm) || 0;
  const labelH = Number(template.height_mm) || 0;

  const hasPagination = paginationEnabled(template);
  const hasPrintRegion = template.elements.some((el) => !!el.printRegion);

  if (profile === 'label') {
    if (hasPagination) {
      warnings.push('[label] pagination is not used on fixed small labels — remove pagination');
    }
    if (hasPrintRegion) {
      warnings.push('[label] printRegion is for A4 multi-page only — remove from label elements');
    }
    for (const el of template.elements) {
      if (el.type === 'text' && (el.fontSize ?? 0) > 14) {
        warnings.push(`[label] Element ${el.id}: fontSize ${el.fontSize}px may be large for a small label`);
      }
    }
  }

  if (profile === 'struk') {
    if (!template.auto_height) {
      warnings.push('[struk] auto_height should be true so roll length follows content');
    }
    if (Math.abs(labelW - 80) > 1) {
      warnings.push(`[struk] width_mm is ${labelW} — struk preset is typically 80 mm`);
    }
    if (hasPagination || hasPrintRegion) {
      warnings.push('[struk] pagination/printRegion are A4 patterns — not used on struk roll');
    }
    for (const el of template.elements) {
      if (el.type === 'band' && !el.dataKey?.trim()) {
        warnings.push(`[struk] Band ${el.id} missing dataKey for repeating lines`);
      }
    }
  }

  if (profile === 'a4') {
    const bands = template.elements.filter((el) => el.type === 'band');
    const tables = template.elements.filter((el) => el.type === 'table');
    const flowLikely = bands.length > 0 || tables.some((t) => t.dataKey);

    if (flowLikely && !hasPagination) {
      warnings.push('[a4] pagination.enabled should be true when using flow table/band for multi-page print');
    }

    const targetId = template.pagination?.tableElementId?.trim();
    if (hasPagination && targetId && !template.elements.some((el) => el.id === targetId)) {
      warnings.push(`[a4] pagination.tableElementId "${targetId}" does not match any element id`);
    }

    for (const band of bands) {
      const children = collectBandChildren(template, band);
      const childTables = children.filter((c) => c.type === 'table');
      if (childTables.length > 1) {
        warnings.push(`[a4] Band ${band.id} has ${childTables.length} nested tables — prefer one detail table per band for pagination`);
      }
      if (!band.dataKey?.trim()) {
        warnings.push(`[a4] Band ${band.id} missing dataKey`);
      }
    }

    const contentWidth = labelW - 20;
    for (const el of tables) {
      const sum = tableColumnWidthSum(el);
      if (sum > 0 && Math.abs(sum - contentWidth) > 25) {
        warnings.push(
          `[a4] Table ${el.id}: column widths sum to ${sum.toFixed(1)} mm (~${contentWidth} mm content width expected with 10 mm margins)`
        );
      }
    }

    const footerY = labelH - 15;
    for (const el of template.elements) {
      if (el.y >= footerY - 5 && el.type === 'text' && !el.printRegion && !el.bandId) {
        warnings.push(`[a4] Element ${el.id} near page bottom (y=${el.y}) — set printRegion to pageFooter or lastPageOnly`);
      }
    }
  }

  return warnings;
};

/** Validasi struktur dan aturan layout label (shared MCP + app). */
export const validateLayout = (template: TemplateWithSample): ValidateLayoutResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  const profile = detectLayoutProfile(template);

  const labelW = Number(template.width_mm) || 0;
  const labelH = Number(template.height_mm) || 0;

  if (!labelW || !labelH) {
    errors.push('width_mm and height_mm must be positive numbers');
  }

  const ids = new Set<string>();

  for (const el of template.elements) {
    const label = el.id || '(no id)';
    if (!el.id) {
      errors.push('Element missing id');
    } else if (ids.has(el.id)) {
      errors.push(`Duplicate element id: ${el.id}`);
    } else {
      ids.add(el.id);
    }

    if (!KNOWN_TYPES.has(el.type)) {
      errors.push(`Unknown element type "${el.type}" on ${label}`);
    }

    if (labelW > 0 && labelH > 0 && profile !== 'struk') {
      const bounds = getElementBoundsMm(el);
      if (!el.bandId && bounds.right > labelW + 0.5 && bounds.bottom > labelH + 0.5) {
        warnings.push(
          `Element ${label} may extend outside label (${bounds.right.toFixed(1)}×${bounds.bottom.toFixed(1)} mm vs ${labelW}×${labelH} mm)`
        );
      } else if (!el.bandId && bounds.right > labelW + 0.5) {
        warnings.push(`Element ${label} may extend outside label width (${bounds.right.toFixed(1)} mm vs ${labelW} mm)`);
      } else if (!el.bandId && bounds.bottom > labelH + 0.5 && profile === 'label') {
        warnings.push(`Element ${label} may extend below label (${bounds.bottom.toFixed(1)} mm vs ${labelH} mm)`);
      }
    }

    if (el.type === 'table' && (!el.columns || el.columns.length === 0)) {
      warnings.push(`Table ${label} has no columns`);
    }

    if (el.type === 'barcode' && (el.width === undefined || el.height === undefined)) {
      warnings.push(`Barcode ${label} missing explicit width/height`);
    }
  }

  if (template.sample_data && Object.keys(template.sample_data).length > 0) {
    for (const el of template.elements) {
      const tokens = collectElementTokens(el);
      const { keys, context } = sampleKeysForElement(template, el);
      for (const token of tokens) {
        if (PAGE_TOKENS.has(token)) continue;
        if (!keys.has(token)) {
          warnings.push(`Token {{${token}}} on ${el.id} not found in ${context} keys`);
        }
      }
    }
  }

  warnings.push(...validateLayoutPrintHints(template, profile));

  return { ok: errors.length === 0, errors, warnings, profile };
};
