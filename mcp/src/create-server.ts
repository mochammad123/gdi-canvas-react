import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { LAYOUT_SPEC_TEXT } from './lib/layout-spec.ts';
import { registerPushCanvasDraftTool } from './tools/push-canvas-draft.ts';
import { registerLayoutLibraryTools } from './tools/layout-library-tools.ts';
import { registerGetLayoutRecipeTool } from './tools/get-layout-recipe.ts';
import { registerValidateLayoutTool } from './tools/validate-layout-tool.ts';

export type GetChannelId = () => string | undefined;

export const createServer = (getChannelId: GetChannelId): McpServer => {
  const server = new McpServer({
    name: 'print-layout-designer',
    version: '0.4.0',
  });

  registerLayoutLibraryTools(server, getChannelId);
  registerGetLayoutRecipeTool(server);
  registerPushCanvasDraftTool(server, getChannelId);
  registerValidateLayoutTool(server, getChannelId);

  server.registerResource('layout-spec', 'layout://spec', { title: 'Layout spec cheat sheet', mimeType: 'text/markdown' }, async (uri) => ({
    contents: [{ uri: uri.href, mimeType: 'text/markdown', text: LAYOUT_SPEC_TEXT }],
  }));

  return server;
};
