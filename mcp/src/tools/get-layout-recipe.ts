import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { listRecipeCatalog, loadRecipeTemplate, recipeSpecificHints } from '../lib/recipe-catalog.ts';

export const registerGetLayoutRecipeTool = (server: McpServer): void => {
  server.registerTool(
    'get_layout_recipe',
    {
      description:
        'Bootstrap LabelTemplate recipes per paper profile (label / struk / A4). ' +
        'Use list: true or omit recipeId for catalog; use recipeId for full JSON + hints. ' +
        'Prefer read_template(layoutId) after user-polished layouts exist in layout-library.',
      inputSchema: z.object({
        list: z.boolean().optional().describe('If true, return recipe catalog only'),
        recipeId: z.string().optional().describe('e.g. label_80x30, form_a4_landscape_band'),
      }),
    },
    async ({ list, recipeId }) => {
      if (list || !recipeId) {
        const { recipes, profileHints } = listRecipeCatalog();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ recipes, profileHints }, null, 2),
            },
          ],
        };
      }

      const loaded = loadRecipeTemplate(recipeId);
      if (!loaded.ok) {
        return { content: [{ type: 'text', text: loaded.message }], isError: true };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                recipeId: loaded.meta.recipeId,
                meta: loaded.meta,
                hints: recipeSpecificHints(loaded.meta),
                template: loaded.template,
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
