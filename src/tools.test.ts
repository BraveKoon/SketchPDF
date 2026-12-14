import { describe, it, expect } from 'vitest';
import { GROUPS, TOOLS } from './tools';

describe('home groups', () => {
  it('list every tool exactly once and nothing unknown', () => {
    const grouped = GROUPS.flatMap((g) => g.ids).sort();
    expect(grouped).toEqual(TOOLS.map((t) => t.id).sort());
  });
});
