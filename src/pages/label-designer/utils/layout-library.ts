import { LabelTemplate, SavedLayout } from '../types';
import { BLANK_TEMPLATE, DEFAULT_TEMPLATE, STORAGE_KEY_ACTIVE_LAYOUT_ID, STORAGE_KEY_LAYOUTS, STORAGE_KEY_TEMPLATE } from '../constants';
import { scheduleAgentLayoutLibrarySync } from './agent-layout-library';
import { readStoredPresets, sanitizeTemplate } from './io';

const nowIso = (): string => new Date().toISOString();

export const isValidSavedLayout = (item: unknown): item is SavedLayout =>
  !!item &&
  typeof (item as SavedLayout).id === 'string' &&
  !!(item as SavedLayout).template &&
  typeof (item as SavedLayout).template.name === 'string' &&
  typeof (item as SavedLayout).createdAt === 'string' &&
  typeof (item as SavedLayout).updatedAt === 'string' &&
  Array.isArray((item as SavedLayout).template.elements);

const parseLegacyTemplate = (): LabelTemplate | null => {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEMPLATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LabelTemplate;
    if (!parsed?.width_mm || !parsed?.height_mm || !Array.isArray(parsed.elements)) return null;
    return sanitizeTemplate(parsed);
  } catch {
    return null;
  }
};

const layoutId = (prefix: string): string => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const createSavedLayoutFromTemplate = (template: LabelTemplate, idPrefix = 'layout'): SavedLayout => {
  const ts = nowIso();
  const name = template.name?.trim() || 'Label baru';
  return {
    id: layoutId(idPrefix),
    template: sanitizeTemplate({ ...template, name }),
    createdAt: ts,
    updatedAt: ts,
  };
};

const migrateFromLegacy = (): SavedLayout[] => {
  const layouts: SavedLayout[] = [];
  const names = new Set<string>();

  const legacy = parseLegacyTemplate() ?? sanitizeTemplate(DEFAULT_TEMPLATE);
  const first = createSavedLayoutFromTemplate(legacy, 'layout_migrated');
  layouts.push(first);
  names.add(first.template.name);

  const presets = readStoredPresets();
  for (const preset of presets) {
    const name = preset.template.name?.trim() || 'Preset';
    if (names.has(name)) continue;
    names.add(name);
    const ts = preset.createdAt || nowIso();
    layouts.push({
      id: preset.id.startsWith('preset_') ? preset.id : layoutId('layout_preset'),
      template: sanitizeTemplate({ ...preset.template, name }),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  if (layouts.length === 0) {
    layouts.push(createSavedLayoutFromTemplate(BLANK_TEMPLATE, 'layout_default'));
  }

  return layouts;
};

export const readSavedLayouts = (): SavedLayout[] => {
  if (typeof localStorage === 'undefined') return [createSavedLayoutFromTemplate(BLANK_TEMPLATE)];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LAYOUTS);
    if (!raw) {
      const migrated = migrateFromLegacy();
      persistSavedLayouts(migrated, migrated[0]?.id ?? null, migrated[0]?.template ?? BLANK_TEMPLATE);
      return migrated;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const migrated = migrateFromLegacy();
      persistSavedLayouts(migrated, migrated[0]?.id ?? null, migrated[0]?.template ?? BLANK_TEMPLATE);
      return migrated;
    }
    const valid = parsed.filter(isValidSavedLayout);
    if (valid.length === 0) {
      const migrated = migrateFromLegacy();
      persistSavedLayouts(migrated, migrated[0]?.id ?? null, migrated[0]?.template ?? BLANK_TEMPLATE);
      return migrated;
    }
    return valid.map((l) => ({
      ...l,
      template: sanitizeTemplate(l.template),
    }));
  } catch {
    return [createSavedLayoutFromTemplate(BLANK_TEMPLATE)];
  }
};

export const readActiveLayoutId = (layouts: SavedLayout[]): string => {
  if (typeof localStorage === 'undefined') return layouts[0]?.id ?? '';
  const stored = localStorage.getItem(STORAGE_KEY_ACTIVE_LAYOUT_ID);
  if (stored && layouts.some((l) => l.id === stored)) return stored;
  return layouts[0]?.id ?? '';
};

export const persistSavedLayouts = (layouts: SavedLayout[], activeId: string | null, activeTemplate?: LabelTemplate): void => {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY_LAYOUTS, JSON.stringify(layouts));
  if (activeId) {
    localStorage.setItem(STORAGE_KEY_ACTIVE_LAYOUT_ID, activeId);
  }
  if (activeTemplate) {
    localStorage.setItem(STORAGE_KEY_TEMPLATE, JSON.stringify(sanitizeTemplate(activeTemplate)));
  }
  if (activeId && layouts.length > 0) {
    scheduleAgentLayoutLibrarySync(layouts, activeId);
  }
};

export const flushActiveLayout = (layouts: SavedLayout[], activeId: string, template: LabelTemplate): SavedLayout[] => {
  const ts = nowIso();
  const sanitized = sanitizeTemplate(template);
  return layouts.map((l) => (l.id === activeId ? { ...l, template: sanitized, updatedAt: ts } : l));
};

export const nextDefaultLayoutName = (layouts: SavedLayout[]): string => {
  const base = 'Layout baru';
  const used = new Set(layouts.map((l) => l.template.name));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
};
