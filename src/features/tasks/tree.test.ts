import { describe, expect, it } from 'vitest';
import { descendantIds } from './tree';

describe('descendantIds', () => {
  const rows = [
    { id: 'trip', parentTaskId: null },
    { id: 'pack', parentTaskId: 'trip' },
    { id: 'passport', parentTaskId: 'pack' },
    { id: 'renew', parentTaskId: 'passport' },
    { id: 'book', parentTaskId: 'trip' },
    { id: 'other', parentTaskId: null },
    { id: 'a', parentTaskId: 'b' },
    { id: 'b', parentTaskId: 'a' },
  ];
  it('walks every level below the root', () => {
    expect(descendantIds('trip', rows)).toEqual(['pack', 'book', 'passport', 'renew']);
    expect(descendantIds('pack', rows)).toEqual(['passport', 'renew']);
    expect(descendantIds('renew', rows)).toEqual([]);
    expect(descendantIds('other', rows)).toEqual([]);
  });
  it('survives a cycle', () => {
    expect(descendantIds('a', rows)).toEqual(['b']);
  });
});
