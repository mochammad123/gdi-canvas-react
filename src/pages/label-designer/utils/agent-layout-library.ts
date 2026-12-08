import { SavedLayout } from '../types';
import { getOrCreateAgentChannelId, randomUuid } from './agent-channel';

export type AgentLayoutLibraryEnvelope = {
  syncId: string;
  updatedAt: string;
  source: 'print-layout-designer';
  activeLayoutId: string;
  layouts: SavedLayout[];
};

const SYNC_DEBOUNCE_MS = 1500;

let pending: { layouts: SavedLayout[]; activeLayoutId: string; channelId: string } | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

const buildEnvelope = (layouts: SavedLayout[], activeLayoutId: string): AgentLayoutLibraryEnvelope => ({
  syncId: randomUuid(),
  updatedAt: new Date().toISOString(),
  source: 'print-layout-designer',
  activeLayoutId,
  layouts,
});

const resolveSyncUrl = (channelId: string): string => {
  const base = import.meta.env.VITE_MCP_SYNC_URL?.trim();
  const path = `/agent/channels/${encodeURIComponent(channelId)}/layout-library`;
  if (base) {
    return `${base.replace(/\/$/, '')}${path}`;
  }
  return path;
};

const postEnvelope = async (envelope: AgentLayoutLibraryEnvelope, channelId: string): Promise<void> => {
  const token = import.meta.env.VITE_MCP_SYNC_TOKEN?.trim();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(resolveSyncUrl(channelId), {
    method: 'POST',
    headers,
    body: JSON.stringify(envelope),
  });
  if (!response.ok) {
    throw new Error(`Layout library sync failed: ${response.status}`);
  }
};

const flushSync = (): void => {
  if (!pending) return;
  const snapshot = pending;
  pending = null;
  const envelope = buildEnvelope(snapshot.layouts, snapshot.activeLayoutId);
  void postEnvelope(envelope, snapshot.channelId).catch(() => {
    // Designer remains usable when MCP is offline.
  });
};

export const scheduleAgentLayoutLibrarySync = (layouts: SavedLayout[], activeLayoutId: string): void => {
  if (typeof window === 'undefined') return;
  if (layouts.length === 0) return;
  const channelId = getOrCreateAgentChannelId();
  pending = { layouts, activeLayoutId, channelId };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    flushSync();
  }, SYNC_DEBOUNCE_MS);
};
