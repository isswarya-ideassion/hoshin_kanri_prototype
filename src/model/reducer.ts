import { SECTIONS, SECTION_ORDER } from './types';
import type { Item, LinkLevel, Matrix, MetricValue, SectionKey, Status } from './types';
import { GRID_LEVELS, OWNER_LEVELS, allowedPair, findLink, itemById, itemsBySection } from './selectors';

export type Action =
  | { type: 'addItem'; item: Omit<Item, 'order'> }
  | { type: 'updateItem'; id: string; patch: Partial<Omit<Item, 'id' | 'section' | 'order'>> }
  | { type: 'deleteItem'; id: string }
  | { type: 'moveItem'; id: string; dir: 'up' | 'down' }
  | { type: 'cycleLink'; x: string; y: string }
  | { type: 'setOverride'; id: string; value: Status; reason: string; at: string }
  | { type: 'clearOverride'; id: string }
  | { type: 'addMetricValue'; id: string; value: MetricValue }
  | { type: 'deleteMetricValue'; id: string; valueId: string }
  | { type: 'replaceMatrix'; matrix: Matrix };

/** Reassign order 0..n-1 within each section, preserving current relative order. */
function normalise(items: Item[]): Item[] {
  const next = new Map<string, number>();
  for (const key of SECTION_ORDER) {
    items
      .filter((i) => i.section === key)
      .sort((a, b) => a.order - b.order)
      .forEach((i, idx) => next.set(i.id, idx));
  }
  return items.map((i) => ({ ...i, order: next.get(i.id) ?? i.order }));
}

/** Next level in the cycle for a pair: blank → first → second → third → blank. */
export function nextLevel(current: LinkLevel | undefined, ownerCell: boolean): LinkLevel | undefined {
  const levels = ownerCell ? OWNER_LEVELS : GRID_LEVELS;
  if (!current) return levels[0];
  const idx = levels.indexOf(current);
  return idx >= 0 && idx < levels.length - 1 ? levels[idx + 1] : undefined;
}

function patchItem(m: Matrix, id: string, fn: (i: Item) => Item): Matrix {
  return { ...m, items: m.items.map((i) => (i.id === id ? fn(i) : i)) };
}

export function matrixReducer(m: Matrix, action: Action): Matrix {
  switch (action.type) {
    case 'addItem': {
      const section: SectionKey = action.item.section;
      const count = m.items.filter((i) => i.section === section).length;
      if (count >= SECTIONS[section].max) return m;
      return { ...m, items: [...m.items, { ...action.item, order: count }] };
    }
    case 'updateItem':
      return patchItem(m, action.id, (i) => ({ ...i, ...action.patch }));
    case 'deleteItem': {
      const items = normalise(m.items.filter((i) => i.id !== action.id));
      const links = m.links.filter((l) => l.a !== action.id && l.b !== action.id);
      return { items, links };
    }
    case 'moveItem': {
      const item = itemById(m, action.id);
      if (!item) return m;
      const list = itemsBySection(m, item.section);
      const idx = list.findIndex((i) => i.id === action.id);
      const swapIdx = action.dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= list.length) return m;
      const other = list[swapIdx];
      return {
        ...m,
        items: m.items.map((i) =>
          i.id === item.id ? { ...i, order: other.order } : i.id === other.id ? { ...i, order: item.order } : i,
        ),
      };
    }
    case 'cycleLink': {
      const ix = itemById(m, action.x);
      const iy = itemById(m, action.y);
      if (!ix || !iy || !allowedPair(ix.section, iy.section)) return m;
      // Canonical order: `a` is the item in the earlier section.
      const [a, b] = SECTION_ORDER.indexOf(ix.section) <= SECTION_ORDER.indexOf(iy.section) ? [ix, iy] : [iy, ix];
      const existing = findLink(m, a.id, b.id);
      const level = nextLevel(existing?.level, b.section === 'owners');
      const others = m.links.filter((l) => l !== existing);
      return { ...m, links: level ? [...others, { a: a.id, b: b.id, level }] : others };
    }
    case 'setOverride':
      return patchItem(m, action.id, (i) => ({
        ...i,
        statusOverride: { value: action.value, reason: action.reason, at: action.at },
      }));
    case 'clearOverride':
      return patchItem(m, action.id, (i) => {
        const { statusOverride: _removed, ...rest } = i;
        return rest;
      });
    case 'addMetricValue':
      return patchItem(m, action.id, (i) =>
        i.metric ? { ...i, metric: { ...i.metric, values: [...i.metric.values, action.value] } } : i,
      );
    case 'deleteMetricValue':
      return patchItem(m, action.id, (i) =>
        i.metric
          ? { ...i, metric: { ...i.metric, values: i.metric.values.filter((v) => v.id !== action.valueId) } }
          : i,
      );
    case 'replaceMatrix':
      return action.matrix;
  }
}
