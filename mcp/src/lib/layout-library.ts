import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { isValidSavedLayout } from '../../../src/pages/label-designer/utils/layout-library.ts';
import type { SavedLayout } from '../../../src/pages/label-designer/types/index.ts';
import { resolveChannelPaths, resolveRepoFile, resolveWritableAgentPath } from './canvas-paths.ts';

export type AgentLayoutLibraryEnvelope = {
  syncId: string;
  updatedAt: string;
  source: 'print-layout-designer';
  activeLayoutId: string;
  layouts: SavedLayout[];
};

export type LayoutSummary = {
  layoutId: string;
  name: string;
  width_mm: number;
  height_mm: number;
  updatedAt: string;
  active: boolean;
};

const parseEnvelope = (raw: unknown): AgentLayoutLibraryEnvelope | null => {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const syncId = record.syncId;
  const updatedAt = record.updatedAt;
  const activeLayoutId = record.activeLayoutId;
  const layoutsRaw = record.layouts;
  if (typeof syncId !== 'string' || !syncId.trim()) return null;
  if (typeof updatedAt !== 'string') return null;
  if (typeof activeLayoutId !== 'string') return null;
  if (!Array.isArray(layoutsRaw)) return null;
  const layouts = layoutsRaw.filter(isValidSavedLayout);
  if (layouts.length === 0) return null;
  return {
    syncId,
    updatedAt,
    source: 'print-layout-designer',
    activeLayoutId,
    layouts,
  };
};

export const readLayoutLibrary = (channelId: string): AgentLayoutLibraryEnvelope | null => {
  const abs = resolveRepoFile(resolveChannelPaths(channelId).layoutLibrary);
  if (!fs.existsSync(abs)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8')) as unknown;
    return parseEnvelope(raw);
  } catch {
    return null;
  }
};

export const writeLayoutLibrary = (envelope: AgentLayoutLibraryEnvelope, channelId: string): void => {
  const layouts = envelope.layouts.filter(isValidSavedLayout);
  if (layouts.length === 0) {
    throw new Error('Layout library must contain at least one valid layout');
  }
  const normalized: AgentLayoutLibraryEnvelope = {
    syncId: envelope.syncId?.trim() || randomUUID(),
    updatedAt: envelope.updatedAt || new Date().toISOString(),
    source: 'print-layout-designer',
    activeLayoutId: envelope.activeLayoutId,
    layouts,
  };
  const abs = resolveWritableAgentPath(resolveChannelPaths(channelId).layoutLibrary);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
};

export const parseLayoutLibraryBody = (raw: unknown): AgentLayoutLibraryEnvelope | null => parseEnvelope(raw);

export const listLayoutSummaries = (channelId: string): { summaries: LayoutSummary[]; hint?: string } => {
  const library = readLayoutLibrary(channelId);
  if (!library) {
    return {
      summaries: [],
      hint: 'No layout-library.json for this channel yet. Open Print Layout Designer once so saved layouts sync from localStorage.',
    };
  }
  const summaries: LayoutSummary[] = library.layouts.map((layout) => ({
    layoutId: layout.id,
    name: layout.template.name,
    width_mm: layout.template.width_mm,
    height_mm: layout.template.height_mm,
    updatedAt: layout.updatedAt,
    active: layout.id === library.activeLayoutId,
  }));
  return { summaries };
};

export const getLayoutById = (
  layoutId: string,
  channelId: string
): { ok: true; template: SavedLayout['template'] } | { ok: false; message: string } => {
  const library = readLayoutLibrary(channelId);
  if (!library) {
    return {
      ok: false,
      message: 'layout-library.json not found for this channel. Open Print Layout Designer so knitto_saved_layouts syncs to the agent mirror.',
    };
  }
  const entry = library.layouts.find((l) => l.id === layoutId);
  if (!entry) {
    return { ok: false, message: `Layout id not found: ${layoutId}` };
  }
  return { ok: true, template: entry.template };
};
