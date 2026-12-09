import path from 'node:path';
import { fileURLToPath } from 'node:url';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));

/** gdi-canvas-react package root. Override with REPO_ROOT (Docker mount). */
export const getRepoRoot = (): string => process.env.REPO_ROOT?.trim() || path.resolve(THIS_DIR, '../../../');

export const REPO_ROOT = getRepoRoot();

export const AGENT_PUBLIC_PREFIX = 'public/agent/';

export const AGENT_CHANNEL_HEADER = 'X-Channel';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CHANNEL_SLUG = /^[a-zA-Z0-9_-]{8,64}$/;

export type AgentChannelPaths = {
  canvasDraft: string;
  layoutLibrary: string;
};

export const assertValidChannelId = (raw: string): string => {
  const channelId = raw.trim();
  if (!channelId || channelId.includes('..') || channelId.includes('/')) {
    throw new Error('Invalid channel id');
  }
  if (!UUID_V4.test(channelId) && !CHANNEL_SLUG.test(channelId)) {
    throw new Error('Invalid channel id format');
  }
  return channelId;
};

export const resolveChannelPaths = (channelId: string): AgentChannelPaths => {
  const id = assertValidChannelId(channelId);
  const prefix = `${AGENT_PUBLIC_PREFIX}channels/${id}/`;
  return {
    canvasDraft: `${prefix}canvas-draft.json`,
    layoutLibrary: `${prefix}layout-library.json`,
  };
};

export const readChannelIdHeader = (headers: Record<string, string | string[] | undefined>): string | undefined => {
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== AGENT_CHANNEL_HEADER.toLowerCase()) continue;
    if (typeof value !== 'string' || !value.trim()) return undefined;
    try {
      return assertValidChannelId(value);
    } catch {
      return undefined;
    }
  }
  return undefined;
};

const assertInsideRepo = (abs: string): void => {
  const normalizedRoot = path.resolve(getRepoRoot());
  const normalizedAbs = path.resolve(abs);
  if (!normalizedAbs.startsWith(normalizedRoot + path.sep) && normalizedAbs !== normalizedRoot) {
    throw new Error('Path outside repository');
  }
};

export const resolveRepoFile = (relativePath: string): string => {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (normalized.includes('..')) {
    throw new Error('Path traversal not allowed');
  }
  const abs = path.resolve(getRepoRoot(), normalized);
  assertInsideRepo(abs);
  return abs;
};

export const resolveWritableAgentPath = (relativePath: string): string => {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (normalized.includes('..')) {
    throw new Error('Path traversal not allowed');
  }
  if (!normalized.startsWith(AGENT_PUBLIC_PREFIX)) {
    throw new Error(`Write not allowed for "${relativePath}". MCP may only write under ${AGENT_PUBLIC_PREFIX}.`);
  }
  const abs = path.resolve(getRepoRoot(), normalized);
  assertInsideRepo(abs);
  return abs;
};
