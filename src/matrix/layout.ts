import type { Matrix, SectionKey } from '../model/types';

export const CELL = 28;
export const CENTER_W = 440;
export const CENTER_H = 360;
const GAP = 8; // between metrics and owners
const MARGIN = 16;
const MIN_OWNER_COLS = 3; // keeps the "Owners" label visible even when there are few owners

export type Counts = Record<SectionKey, number>;

export function countsOf(matrix: Matrix): Counts {
  const c: Counts = { goals: 0, annual: 0, priorities: 0, metrics: 0, owners: 0 };
  for (const i of matrix.items) c[i.section]++;
  return c;
}

/** Pure geometry derived from the number of items in each section. Item index 0 is nearest the centre. */
export interface Layout {
  width: number;
  height: number;
  cLeft: number;
  cTop: number;
  cRight: number;
  cBottom: number;
  cx: number;
  cy: number;
  /** Top edge of a horizontal bar: priorities stack upward, goals downward. */
  rowY: (section: 'priorities' | 'goals', index: number) => number;
  /** Left edge of a vertical bar: annual stacks leftward, metrics and owners rightward. */
  colX: (section: 'annual' | 'metrics' | 'owners', index: number) => number;
  ownersLabel: { x: number; y: number };
}

export function computeLayout(n: Counts): Layout {
  const cLeft = MARGIN + n.annual * CELL;
  const cTop = MARGIN + n.priorities * CELL;
  const cRight = cLeft + CENTER_W;
  const cBottom = cTop + CENTER_H;
  const ownersX0 = cRight + n.metrics * CELL + GAP;
  const ownersBandW = Math.max(n.owners, MIN_OWNER_COLS) * CELL;

  return {
    width: ownersX0 + ownersBandW + MARGIN,
    height: cBottom + Math.max(n.goals, 1) * CELL + MARGIN,
    cLeft,
    cTop,
    cRight,
    cBottom,
    cx: (cLeft + cRight) / 2,
    cy: (cTop + cBottom) / 2,
    rowY: (section, i) => (section === 'priorities' ? cTop - (i + 1) * CELL : cBottom + i * CELL),
    colX: (section, i) => {
      if (section === 'annual') return cLeft - (i + 1) * CELL;
      if (section === 'metrics') return cRight + i * CELL;
      return ownersX0 + i * CELL;
    },
    ownersLabel: { x: ownersX0 + ownersBandW / 2, y: cBottom + 18 },
  };
}
