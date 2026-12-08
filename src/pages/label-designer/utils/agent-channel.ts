import { STORAGE_KEY_AGENT_CHANNEL } from '../constants';

/** ponytail: HTTP LAN (Docker) often has no crypto.randomUUID — secure context only */
export const randomUuid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const getOrCreateAgentChannelId = (): string => {
  const existing = localStorage.getItem(STORAGE_KEY_AGENT_CHANNEL)?.trim();
  if (existing) return existing;
  const id = randomUuid();
  localStorage.setItem(STORAGE_KEY_AGENT_CHANNEL, id);
  return id;
};

export const regenerateAgentChannelId = (): string => {
  const id = randomUuid();
  localStorage.setItem(STORAGE_KEY_AGENT_CHANNEL, id);
  return id;
};

export const buildMcpHeadersSnippet = (channelId: string): string => JSON.stringify({ 'X-Channel': channelId }, null, 2);
