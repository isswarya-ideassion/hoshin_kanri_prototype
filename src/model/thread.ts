import type { Matrix, SectionKey } from './types';

/** Depth in the chain goals → annual → priorities → metrics/owners. */
const DEPTH: Record<SectionKey, number> = { goals: 0, annual: 1, priorities: 2, metrics: 3, owners: 3 };

/**
 * The item plus everything connected to it through the chain. Ancestors and descendants are walked
 * separately, so siblings (e.g. other metrics of the same priority) are not pulled in.
 * Goals↔metrics links are informational and are not followed.
 */
export function threadIds(matrix: Matrix, id: string): Set<string> {
  const byId = new Map(matrix.items.map((i) => [i.id, i]));
  const result = new Set<string>([id]);

  const walk = (startId: string, direction: 1 | -1) => {
    const stack = [startId];
    while (stack.length) {
      const cur = byId.get(stack.pop()!)!;
      for (const l of matrix.links) {
        const otherId = l.a === cur.id ? l.b : l.b === cur.id ? l.a : undefined;
        const other = otherId ? byId.get(otherId) : undefined;
        if (!other) continue;
        const isGoalMetric =
          (cur.section === 'goals' && other.section === 'metrics') ||
          (cur.section === 'metrics' && other.section === 'goals');
        if (isGoalMetric) continue;
        if (DEPTH[other.section] - DEPTH[cur.section] !== direction) continue;
        if (!result.has(other.id)) {
          result.add(other.id);
          stack.push(other.id);
        }
      }
    }
  };

  if (byId.has(id)) {
    walk(id, 1);
    walk(id, -1);
  }
  return result;
}
