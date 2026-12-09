import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';

const sampleLayout = {
  id: 'layout_test_1',
  template: {
    name: 'Test label',
    width_mm: 80,
    height_mm: 30,
    elements: [{ id: 't1', type: 'text', x: 1, y: 1, text: 'Hi', fontSize: 10 }],
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const CHANNEL_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CHANNEL_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('layout library mirror', () => {
  let tmpRoot: string;
  let prevRepoRoot: string | undefined;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'canvas-mcp-'));
    fs.mkdirSync(path.join(tmpRoot, 'public', 'agent'), { recursive: true });
    prevRepoRoot = process.env.REPO_ROOT;
    process.env.REPO_ROOT = tmpRoot;
  });

  afterEach(() => {
    if (prevRepoRoot === undefined) {
      delete process.env.REPO_ROOT;
    } else {
      process.env.REPO_ROOT = prevRepoRoot;
    }
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('returns empty list with hint when mirror file is missing', async () => {
    const { listLayoutSummaries } = await import('./layout-library.ts');
    const result = listLayoutSummaries(CHANNEL_A);
    assert.deepEqual(result.summaries, []);
    assert.match(result.hint ?? '', /layout-library/i);
  });

  it('reads and resolves layout by id after write', async () => {
    const { writeLayoutLibrary, getLayoutById, listLayoutSummaries } = await import('./layout-library.ts');

    writeLayoutLibrary(
      {
        syncId: 'sync-1',
        updatedAt: '2026-01-02T00:00:00.000Z',
        source: 'print-layout-designer',
        activeLayoutId: sampleLayout.id,
        layouts: [sampleLayout],
      },
      CHANNEL_A
    );

    const { summaries } = listLayoutSummaries(CHANNEL_A);
    assert.equal(summaries.length, 1);
    assert.equal(summaries[0]?.layoutId, sampleLayout.id);
    assert.equal(summaries[0]?.active, true);

    const resolved = getLayoutById(sampleLayout.id, CHANNEL_A);
    assert.equal(resolved.ok, true);
    if (resolved.ok) {
      assert.equal(resolved.template.name, 'Test label');
    }
  });

  it('isolates two channels on disk', async () => {
    const { writeLayoutLibrary, getLayoutById } = await import('./layout-library.ts');
    const layoutB = { ...sampleLayout, id: 'layout_b', template: { ...sampleLayout.template, name: 'B only' } };

    writeLayoutLibrary(
      {
        syncId: 'sync-a',
        updatedAt: '2026-01-02T00:00:00.000Z',
        source: 'print-layout-designer',
        activeLayoutId: sampleLayout.id,
        layouts: [sampleLayout],
      },
      CHANNEL_A
    );
    writeLayoutLibrary(
      {
        syncId: 'sync-b',
        updatedAt: '2026-01-02T00:00:00.000Z',
        source: 'print-layout-designer',
        activeLayoutId: layoutB.id,
        layouts: [layoutB],
      },
      CHANNEL_B
    );

    const inA = getLayoutById(sampleLayout.id, CHANNEL_A);
    const inB = getLayoutById(sampleLayout.id, CHANNEL_B);
    assert.equal(inA.ok, true);
    assert.equal(inB.ok, false);
    const onlyB = getLayoutById(layoutB.id, CHANNEL_B);
    assert.equal(onlyB.ok, true);
  });
});
