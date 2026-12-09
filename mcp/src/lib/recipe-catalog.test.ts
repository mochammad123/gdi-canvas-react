import assert from 'node:assert/strict';
import test from 'node:test';
import { loadRecipeTemplate, listRecipeCatalog } from './recipe-catalog.ts';
import { parseTemplateStructure, validateLayout } from './validate-layout-core.ts';

test('recipe catalog lists four recipes', () => {
  const { recipes } = listRecipeCatalog();
  assert.equal(recipes.length, 4);
});

test('all golden recipes validate', () => {
  for (const id of ['label_80x30', 'struk_80_auto', 'a4_portrait_table', 'form_a4_landscape_band']) {
    const loaded = loadRecipeTemplate(id);
    assert.equal(loaded.ok, true);
    if (!loaded.ok) return;
    const parsed = parseTemplateStructure(loaded.template);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const result = validateLayout(parsed.template);
    assert.equal(result.ok, true);
  }
});
