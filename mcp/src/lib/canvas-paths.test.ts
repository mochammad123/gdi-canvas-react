import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertValidChannelId, readChannelIdHeader, resolveChannelPaths } from './canvas-paths.ts';

describe('agent channel ids', () => {
  it('accepts uuid v4 and slugs', () => {
    const uuid = 'a1b2c3d4-e5f6-4789-a012-3456789abcde';
    assert.equal(assertValidChannelId(uuid), uuid);
    assert.equal(assertValidChannelId('my_team_ch'), 'my_team_ch');
  });

  it('rejects traversal and short ids', () => {
    assert.throws(() => assertValidChannelId('../evil'), /Invalid channel id/);
    assert.throws(() => assertValidChannelId('short'), /format/);
  });

  it('resolveChannelPaths nests under public/agent/channels', () => {
    const paths = resolveChannelPaths('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    assert.match(paths.canvasDraft, /channels\/aaaaaaaa/);
    assert.match(paths.layoutLibrary, /layout-library\.json$/);
  });

  it('reads X-Channel header case-insensitively', () => {
    const id = readChannelIdHeader({ 'x-channel': 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' });
    assert.equal(id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  });
});
