import { describe, expect, it } from 'vitest';
import { matrixReducer } from './reducer';
import { createSampleMatrix } from './sampleData';
import { findLink, itemsBySection, positionalLabel } from './selectors';
import type { Matrix } from './types';

const sample = createSampleMatrix;
const cycle = (m: Matrix, x: string, y: string) => matrixReducer(m, { type: 'cycleLink', x, y });

describe('cycleLink', () => {
  it('cycles blank → strong → medium → weak → blank', () => {
    let m: Matrix = sample();
    expect(findLink(m, 'goal-2', 'annual-1')).toBeUndefined();
    const seen = [];
    for (let i = 0; i < 4; i++) {
      m = cycle(m, 'goal-2', 'annual-1');
      seen.push(findLink(m, 'goal-2', 'annual-1')?.level);
    }
    expect(seen).toEqual(['strong', 'medium', 'weak', undefined]);
  });

  it('cycles owner cells blank → lead → support → informed → blank', () => {
    let m: Matrix = sample();
    const seen = [];
    for (let i = 0; i < 4; i++) {
      m = cycle(m, 'prio-1', 'owner-3');
      seen.push(findLink(m, 'prio-1', 'owner-3')?.level);
    }
    expect(seen).toEqual(['lead', 'support', 'informed', undefined]);
  });

  it('stores links canonically (earlier section first) whichever order the ids arrive in', () => {
    const m = cycle(sample(), 'metric-4', 'prio-1');
    expect(m.links.at(-1)).toMatchObject({ a: 'prio-1', b: 'metric-4' });
  });

  it('ignores pairs that are not allowed (e.g. goal and priority)', () => {
    const before = sample();
    expect(cycle(before, 'goal-1', 'prio-1')).toBe(before);
  });
});

describe('deleteItem', () => {
  it('removes the item, its links, and renumbers the section', () => {
    const m = matrixReducer(sample(), { type: 'deleteItem', id: 'prio-2' });
    expect(m.items.find((i) => i.id === 'prio-2')).toBeUndefined();
    expect(m.links.some((l) => l.a === 'prio-2' || l.b === 'prio-2')).toBe(false);
    expect(itemsBySection(m, 'priorities').map((i) => i.order)).toEqual([0, 1, 2]);
    expect(positionalLabel(m, 'prio-3')).toBe('P2');
  });
});

describe('moveItem', () => {
  it('swaps with the neighbour and ignores moves past the ends', () => {
    let m = matrixReducer(sample(), { type: 'moveItem', id: 'prio-2', dir: 'up' });
    expect(positionalLabel(m, 'prio-2')).toBe('P1');
    expect(positionalLabel(m, 'prio-1')).toBe('P2');
    m = matrixReducer(m, { type: 'moveItem', id: 'prio-2', dir: 'up' });
    expect(positionalLabel(m, 'prio-2')).toBe('P1');
    m = matrixReducer(m, { type: 'moveItem', id: 'prio-4', dir: 'down' });
    expect(positionalLabel(m, 'prio-4')).toBe('P4');
  });
});

describe('addItem', () => {
  it('appends with the next order and respects the section maximum', () => {
    let m = sample();
    m = matrixReducer(m, { type: 'addItem', item: { id: 'goal-3', section: 'goals', title: 'New' } });
    expect(positionalLabel(m, 'goal-3')).toBe('L3');
    const full = matrixReducer(m, { type: 'addItem', item: { id: 'goal-4', section: 'goals', title: 'Too many' } });
    expect(full).toBe(m);
  });
});

describe('overrides and values', () => {
  it('sets and clears an override', () => {
    let m = matrixReducer(sample(), { type: 'setOverride', id: 'prio-1', value: 'at_risk', reason: 'r', at: 't' });
    expect(m.items.find((i) => i.id === 'prio-1')?.statusOverride?.value).toBe('at_risk');
    m = matrixReducer(m, { type: 'clearOverride', id: 'prio-1' });
    expect(m.items.find((i) => i.id === 'prio-1')?.statusOverride).toBeUndefined();
  });

  it('adds and deletes metric values', () => {
    let m = matrixReducer(sample(), {
      type: 'addMetricValue',
      id: 'metric-1',
      value: { id: 'new', value: 30, measuredOn: '2026-07-31' },
    });
    expect(m.items.find((i) => i.id === 'metric-1')?.metric?.values.at(-1)?.id).toBe('new');
    m = matrixReducer(m, { type: 'deleteMetricValue', id: 'metric-1', valueId: 'new' });
    expect(m.items.find((i) => i.id === 'metric-1')?.metric?.values.some((v) => v.id === 'new')).toBe(false);
  });
});
