import { describe, expect, it } from 'vitest';
import { formatSize } from './format-size.ts';

describe('formatSize', () => {
  it.each([
    [300_000, '300 KB'],
    [1_500, '2 KB'],
    [1, '1 KB'],
    [0, '0 KB'],
    [800_000, '800 KB'],
    [1_000_000, '1,0 MB'],
    [4_800_000, '4,8 MB'],
    [25_000_000, '25,0 MB'],
  ])('%i bytes → %s', (bytes, text) => expect(formatSize(bytes)).toBe(text));
});
