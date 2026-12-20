type Node = { id: string; parentTaskId: string | null };

/**
 * Every task below `rootId`, at any depth, in breadth-first order. Subtasks
 * can have subtasks of their own (added 2026-12-20), so deleting a task takes
 * the whole tree and a task can never be moved under one of its own
 * descendants. Cycle-safe.
 */
export function descendantIds(rootId: string, rows: Node[]): string[] {
  const byParent = new Map<string, string[]>();
  for (const r of rows) {
    if (!r.parentTaskId) continue;
    const list = byParent.get(r.parentTaskId) ?? [];
    list.push(r.id);
    byParent.set(r.parentTaskId, list);
  }
  const out: string[] = [];
  const seen = new Set([rootId]);
  const queue = [rootId];
  while (queue.length) {
    const id = queue.shift()!;
    for (const child of byParent.get(id) ?? []) {
      if (seen.has(child)) continue;
      seen.add(child);
      out.push(child);
      queue.push(child);
    }
  }
  return out;
}
