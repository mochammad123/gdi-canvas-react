import { LabelTemplate } from '../types';

export type AgentCanvasDraftEnvelope = {
  draftId: string;
  updatedAt: string;
  source?: string;
  template: LabelTemplate;
};

export const buildAgentCanvasDraftUrl = (channelId: string): string => {
  const base = import.meta.env.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}agent/channels/${encodeURIComponent(channelId)}/canvas-draft.json`;
};

export const parseAgentCanvasDraftEnvelope = (raw: unknown): AgentCanvasDraftEnvelope | null => {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const draftId = record.draftId;
  const template = record.template;
  if (typeof draftId !== 'string' || !draftId.trim()) return null;
  if (!template || typeof template !== 'object') return null;
  const tpl = template as LabelTemplate;
  if (typeof tpl.width_mm !== 'number' || typeof tpl.height_mm !== 'number' || !Array.isArray(tpl.elements)) {
    return null;
  }
  return {
    draftId,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
    source: typeof record.source === 'string' ? record.source : undefined,
    template: tpl,
  };
};
