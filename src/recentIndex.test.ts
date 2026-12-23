import { describe, expect, it } from 'vitest';
import { parseIndex, serialQueue } from './recentIndex';

describe('parseIndex', () => {
  it('keeps relative paths', () => {
    const item = { name: 'a.pdf', paths: ['17-0/a.pdf'], size: 3, at: 17 };
    expect(parseIndex(JSON.stringify([item]))).toEqual([item]);
  });
  it('converts old absolute URIs, whatever container they point at', () => {
    const uri = `file:///var/mobile/OLD-ID/Documents/outputs/17_${encodeURIComponent('역사 1.pdf')}`;
    expect(parseIndex(JSON.stringify([{ name: '역사 1.pdf', uri, size: 3, at: 17 }])))
      .toEqual([{ name: '역사 1.pdf', paths: ['17_역사 1.pdf'], size: 3, at: 17 }]);
  });
  it('ignores damaged data', () => {
    expect(parseIndex('{oops')).toEqual([]);
    expect(parseIndex('{}')).toEqual([]);
    expect(parseIndex('[null, {"name":"x"}]')).toEqual([]);
  });
});

describe('serialQueue', () => {
  it('does not lose parallel read-modify-write updates, even after a failure', async () => {
    const run = serialQueue();
    let list: number[] = [];
    const add = (n: number) => run(async () => {
      const seen = list;
      await new Promise((r) => setTimeout(r, 1));
      if (n === 2) throw new Error('x');
      list = [...seen, n];
    });
    await Promise.allSettled([1, 2, 3, 4].map(add));
    expect(list).toEqual([1, 3, 4]);
  });
});
