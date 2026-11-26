import { SECTIONS } from './types';
import type { Matrix } from './types';
import { allowedPair } from './selectors';

const KEY = 'hoshin-kanri-prototype:v1';

const LEVELS = ['strong', 'medium', 'weak', 'lead', 'support', 'informed'];
const STATUSES = ['on_track', 'at_risk', 'off_track', 'no_data'];

/** Validate unknown JSON into a Matrix. Drops links to missing items; throws a readable Error if the shape is wrong. */
export function parseMatrix(raw: unknown): Matrix {
  const data = (raw && typeof raw === 'object' && 'matrix' in raw ? (raw as { matrix: unknown }).matrix : raw) as
    | Partial<Matrix>
    | null;
  if (!data || !Array.isArray(data.items) || !Array.isArray(data.links)) {
    throw new Error('Not a valid X-matrix file (expected "items" and "links").');
  }
  const ids = new Set<string>();
  for (const i of data.items) {
    if (!i || typeof i.id !== 'string' || typeof i.title !== 'string' || !(i.section in SECTIONS)) {
      throw new Error('An item is missing an id, title or valid section.');
    }
    if (typeof i.order !== 'number') throw new Error(`Item "${i.title}" has no order.`);
    if (i.statusOverride && !STATUSES.includes(i.statusOverride.value)) {
      throw new Error(`Item "${i.title}" has an invalid status override.`);
    }
    if (i.section === 'metrics' && i.metric && !Array.isArray(i.metric.values)) {
      throw new Error(`Metric "${i.title}" has invalid values.`);
    }
    ids.add(i.id);
  }
  const byId = new Map(data.items.map((i) => [i.id, i]));
  const links = data.links.filter((l) => {
    const a = l && byId.get(l.a);
    const b = l && byId.get(l.b);
    return a && b && LEVELS.includes(l.level) && allowedPair(a.section, b.section);
  });
  return { items: data.items, links };
}

export function loadMatrix(): Matrix | undefined {
  try {
    const text = localStorage.getItem(KEY);
    return text ? parseMatrix(JSON.parse(text)) : undefined;
  } catch {
    return undefined;
  }
}

export function saveMatrix(matrix: Matrix): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(matrix));
  } catch {
    /* storage full or unavailable — prototype ignores it */
  }
}

export function exportMatrixJson(matrix: Matrix): string {
  return JSON.stringify({ version: 1, matrix }, null, 2);
}
