import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { LAYOUT_SPEC_TEXT } from '../lib/layout-spec.ts';
import { getLayoutById, listLayoutSummaries } from '../lib/layout-library.ts';
import { resolveAgentChannelId } from '../lib/channel-resolve.ts';
import type { GetChannelId } from '../create-server.ts';

export const registerLayoutLibraryTools = (server: McpServer, getChannelId: GetChannelId): void => {
  server.registerTool(
    'list_reference_templates',
    {
      description:
        'List layouts mirrored from the designer library for this MCP channel (knitto_saved_layouts via public/agent/channels/{channel}/layout-library.json). Requires X-Channel header.',
      inputSchema: z.object({
        channelId: z.string().optional().describe('Debug override; production uses X-Channel header'),
      }),
    },
    async ({ channelId: channelOverride }) => {
      const channel = resolveAgentChannelId(getChannelId, channelOverride);
      if (!channel.ok) {
        return { content: [{ type: 'text', text: channel.message }], isError: true };
      }
      const { summaries, hint } = listLayoutSummaries(channel.channelId);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(hint ? { layouts: summaries, hint } : { layouts: summaries }, null, 2),
          },
        ],
      };
    }
  );

  server.registerTool(
    'read_template',
    {
      description: 'Read a polished LabelTemplate from the user layout library for this channel by layoutId. Requires X-Channel header.',
      inputSchema: z.object({
        layoutId: z.string().describe('Saved layout id from list_reference_templates'),
        channelId: z.string().optional().describe('Debug override; production uses X-Channel header'),
      }),
    },
    async ({ layoutId, channelId: channelOverride }) => {
      const channel = resolveAgentChannelId(getChannelId, channelOverride);
      if (!channel.ok) {
        return { content: [{ type: 'text', text: channel.message }], isError: true };
      }
      const result = getLayoutById(layoutId, channel.channelId);
      if (!result.ok) {
        return { content: [{ type: 'text', text: result.message }], isError: true };
      }
      return { content: [{ type: 'text', text: JSON.stringify(result.template, null, 2) }] };
    }
  );

  server.registerTool(
    'get_layout_spec',
    {
      description: 'Summary of LabelTemplate schema, element types, units, and merge tokens.',
      inputSchema: z.object({}),
    },
    async () => ({ content: [{ type: 'text', text: LAYOUT_SPEC_TEXT }] })
  );
};
