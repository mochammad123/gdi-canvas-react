import { describe, expect, it } from 'vitest';
import { formatMergeTokens } from '../../pages/label-designer/utils/tokens';

describe('formatMergeTokens', () => {
  it('replaces page tokens', () => {
    expect(formatMergeTokens('Halaman {{page}} / {{page_count}}', undefined, { page: 2, pageCount: 5 })).toBe('Halaman 2 / 5');
  });

  it('defaults merge with data keys', () => {
    expect(formatMergeTokens('{{page}} - {{nama}}', { nama: 'Ana' }, { page: 1, pageCount: 3 })).toBe('1 - Ana');
  });
});
