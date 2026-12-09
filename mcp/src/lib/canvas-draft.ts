import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { resolveChannelPaths, resolveWritableAgentPath } from './canvas-paths.ts';

export type AgentCanvasDraftEnvelope = {
  draftId: string;
  updatedAt: string;
  source: 'print-layout-designer-mcp';
  template: Record<string, unknown>;
};

export const writeCanvasDraftEnvelope = (template: Record<string, unknown>, channelId: string): AgentCanvasDraftEnvelope => {
  const envelope: AgentCanvasDraftEnvelope = {
    draftId: randomUUID(),
    updatedAt: new Date().toISOString(),
    source: 'print-layout-designer-mcp',
    template,
  };
  const rel = resolveChannelPaths(channelId).canvasDraft;
  const abs = resolveWritableAgentPath(rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return envelope;
};
