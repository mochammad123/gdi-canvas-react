import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { sanitizeTemplate } from '../../../src/pages/label-designer/utils/io.ts';
import type { LabelTemplate } from '../../../src/pages/label-designer/types/index.ts';
import { resolveChannelPaths } from '../lib/canvas-paths.ts';
import { writeCanvasDraftEnvelope } from '../lib/canvas-draft.ts';
import { resolveAgentChannelId } from '../lib/channel-resolve.ts';
import type { GetChannelId } from '../create-server.ts';
import { parseTemplateStructure } from '../lib/validate-layout-core.ts';

export const registerPushCanvasDraftTool = (server: McpServer, getChannelId: GetChannelId): void => {
  server.registerTool(
    'push_canvas_draft',
    {
      description:
        'Publish a validated layout to the web canvas designer for this MCP channel: writes public/agent/channels/{channel}/canvas-draft.json. ' +
        'Requires X-Channel header in .cursor/mcp.json (same id as in Print Layout Designer).',
      inputSchema: z.object({
        template: z.record(z.string(), z.unknown()),
        channelId: z.string().optional().describe('Debug override; production uses X-Channel header'),
      }),
    },
    async ({ template, channelId: channelOverride }) => {
      const channel = resolveAgentChannelId(getChannelId, channelOverride);
      if (!channel.ok) {
        return { content: [{ type: 'text', text: channel.message }], isError: true };
      }

      const structure = parseTemplateStructure(template);
      if (!structure.ok) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, errors: structure.errors }, null, 2) }],
          isError: true,
        };
      }

      const clean = sanitizeTemplate(structure.template as LabelTemplate);
      const envelope = writeCanvasDraftEnvelope(clean as unknown as Record<string, unknown>, channel.channelId);
      const paths = resolveChannelPaths(channel.channelId);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                channelId: channel.channelId,
                path: paths.canvasDraft,
                draftId: envelope.draftId,
                updatedAt: envelope.updatedAt,
                designerUrl: 'Open print-layout-designer; draft applies within ~2s when the tab is visible.',
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );
};
