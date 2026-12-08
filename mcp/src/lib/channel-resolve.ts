import { assertValidChannelId } from './canvas-paths.ts';

export const MISSING_CHANNEL_HEADER_MSG = 'Missing X-Channel header. Buka designer → salin channel ke .cursor/mcp.json → headers.';

export const resolveAgentChannelId = (
  getChannelId: () => string | undefined,
  override?: string
): { ok: true; channelId: string } | { ok: false; message: string } => {
  if (override?.trim()) {
    try {
      return { ok: true, channelId: assertValidChannelId(override) };
    } catch {
      return { ok: false, message: 'Invalid channelId parameter' };
    }
  }
  const fromSession = getChannelId();
  if (!fromSession) {
    return { ok: false, message: MISSING_CHANNEL_HEADER_MSG };
  }
  return { ok: true, channelId: fromSession };
};
