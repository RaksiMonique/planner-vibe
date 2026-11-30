import { describe, expect, it } from 'vitest';
import { goalsSupportedBy, projectsSupporting } from './inherited-links';

const goals = [
  { id: 'life', parentGoalId: null },
  { id: 'year', parentGoalId: 'life' },
  { id: 'quarter', parentGoalId: 'year' },
  { id: 'other', parentGoalId: null },
  { id: 'a', parentGoalId: 'b' },
  { id: 'b', parentGoalId: 'a' },
];
const links = [
  { goalId: 'quarter', projectId: 'p1' },
  { goalId: 'year', projectId: 'p2' },
  { goalId: 'life', projectId: 'p2' },
  { goalId: 'other', projectId: 'p3' },
  { goalId: 'a', projectId: 'p4' },
];

describe('projectsSupporting', () => {
  it('lists direct links and those made on goals below, naming the goal they come through', () => {
    expect(projectsSupporting('life', goals, links)).toEqual([
      { projectId: 'p2', via: null },
      { projectId: 'p1', via: goals[2] },
    ]);
    expect(projectsSupporting('year', goals, links)).toEqual([
      { projectId: 'p2', via: null },
      { projectId: 'p1', via: goals[2] },
    ]);
    expect(projectsSupporting('quarter', goals, links)).toEqual([{ projectId: 'p1', via: null }]);
  });
  it('ignores goals elsewhere and survives a cycle', () => {
    expect(projectsSupporting('other', goals, links)).toEqual([{ projectId: 'p3', via: null }]);
    expect(projectsSupporting('b', goals, links)).toEqual([{ projectId: 'p4', via: goals[4] }]);
  });
});

describe('goalsSupportedBy', () => {
  it('lists the linked goals, then every goal above them', () => {
    expect(goalsSupportedBy('p1', goals, links)).toEqual([
      { goal: goals[2], via: null },
      { goal: goals[0], via: goals[2] },
      { goal: goals[1], via: goals[2] },
    ]);
  });
  it('keeps a direct link over an inherited one', () => {
    expect(goalsSupportedBy('p2', goals, links)).toEqual([
      { goal: goals[1], via: null },
      { goal: goals[0], via: null },
    ]);
    expect(goalsSupportedBy('p3', goals, links)).toEqual([{ goal: goals[3], via: null }]);
    expect(goalsSupportedBy('nope', goals, links)).toEqual([]);
  });
});
