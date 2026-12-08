import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getLayoutById } from '../lib/layout-library.ts';
import { resolveAgentChannelId } from '../lib/channel-resolve.ts';
import type { GetChannelId } from '../create-server.ts';
import { parseTemplateStructure, validateLayout } from '../lib/validate-layout-core.ts';

const inputSchema = z.object({
  template: z.record(z.string(), z.unknown()).optional().describe('Inline LabelTemplate JSON'),
  layoutId: z.string().optional().describe('Saved layout id from list_reference_templates'),
  channelId: z.string().optional().describe('Debug override when using layoutId; production uses X-Channel header'),
});

export const registerValidateLayoutTool = (server: McpServer, getChannelId: GetChannelId): void => {
  server.registerTool(
    'validate_layout',
    {
      description: 'Validate a LabelTemplate JSON (inline or layoutId from mirrored library). Returns errors and warnings.',
      inputSchema,
    },
    async ({ template, layoutId, channelId: channelOverride }) => {
      let raw: unknown;
      if (template) {
        raw = template;
      } else if (layoutId) {
        const channel = resolveAgentChannelId(getChannelId, channelOverride);
        if (!channel.ok) {
          return { content: [{ type: 'text', text: channel.message }], isError: true };
        }
        const resolved = getLayoutById(layoutId, channel.channelId);
        if (!resolved.ok) {
          return { content: [{ type: 'text', text: resolved.message }], isError: true };
        }
        raw = resolved.template;
      } else {
        return {
          content: [{ type: 'text', text: 'Provide either template or layoutId' }],
          isError: true,
        };
      }

      const parsed = parseTemplateStructure(raw);
      if (!parsed.ok) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: false, errors: parsed.errors }, null, 2) }],
          isError: true,
        };
      }

      const result = validateLayout(parsed.template);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ ...result, name: parsed.template.name }, null, 2),
          },
        ],
        isError: !result.ok,
      };
    }
  );
};
