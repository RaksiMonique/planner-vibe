import { buildAncestorChain } from './grouping';

export type ProjectLink = { goalId: string; projectId: string };
type GoalNode = { id: string; parentGoalId: string | null };

/**
 * A project linked to a goal supports every goal above it as well: a small
 * goal under a larger one carries its projects up (added 2026-11-30). The
 * link is stored once, on the goal the user picked; these helpers read it
 * from either end. `via` is the linked goal an inherited link comes through,
 * null for a link made on the goal itself. A direct link wins over an
 * inherited one. Cycle-safe.
 */
export function projectsSupporting<G extends GoalNode>(
  goalId: string,
  goals: G[],
  links: ProjectLink[]
): Array<{ projectId: string; via: G | null }> {
  const byId = new Map(goals.map((g) => [g.id, g]));
  const out = new Map<string, G | null>();
  // Direct links first, then those inherited from nearer sub-goals before farther ones.
  const ranked = links
    .map((l) => ({ ...l, depth: depthBelow(l.goalId, goalId, byId) }))
    .filter((l) => l.depth !== null)
    .sort((a, b) => a.depth! - b.depth!);
  for (const l of ranked) {
    if (out.has(l.projectId)) continue;
    out.set(l.projectId, l.depth === 0 ? null : (byId.get(l.goalId) ?? null));
  }
  return [...out].map(([projectId, via]) => ({ projectId, via }));
}

/** Goals one project supports: the linked ones, then each one's ancestors. */
export function goalsSupportedBy<G extends GoalNode>(
  projectId: string,
  goals: G[],
  links: ProjectLink[]
): Array<{ goal: G; via: G | null }> {
  const byId = new Map(goals.map((g) => [g.id, g]));
  const direct = links.filter((l) => l.projectId === projectId).map((l) => byId.get(l.goalId));
  const out = new Map<string, { goal: G; via: G | null }>();
  for (const goal of direct) if (goal) out.set(goal.id, { goal, via: null });
  for (const goal of direct) {
    if (!goal) continue;
    for (const ancestor of buildAncestorChain(goal.id, goals)) {
      if (!out.has(ancestor.id)) out.set(ancestor.id, { goal: ancestor, via: goal });
    }
  }
  return [...out.values()];
}

/** How many steps `goalId` sits below `rootId`; 0 when the same; null when not below it. */
function depthBelow(goalId: string, rootId: string, byId: Map<string, GoalNode>): number | null {
  let depth = 0;
  let current: string | null = goalId;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    if (current === rootId) return depth;
    seen.add(current);
    current = byId.get(current)?.parentGoalId ?? null;
    depth += 1;
  }
  return null;
}
