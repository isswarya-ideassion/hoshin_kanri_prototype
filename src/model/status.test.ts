import { describe, expect, it } from 'vitest';
import { computeStatuses, expectedAt, metricStatus } from './status';
import { createSampleMatrix } from './sampleData';
import type { Item, Link, Matrix, Metric } from './types';

const base: Metric = {
  unit: 'u',
  direction: 'higher_better',
  baseline: 0,
  target: 100,
  startDate: '2026-01-01',
  endDate: '2026-01-11', // 10-day period → expected rises 10 per day
  values: [],
};
const withValue = (value: number, measuredOn = '2026-01-06', over: Partial<Metric> = {}): Metric => ({
  ...base,
  ...over,
  values: [{ id: 'v', value, measuredOn }],
});

describe('metricStatus', () => {
  it('is no_data without values', () => {
    expect(metricStatus(base)).toBe('no_data');
  });

  it('computes expected on a straight line (halfway = 50)', () => {
    expect(expectedAt(base, '2026-01-06')).toBe(50);
  });

  it('applies the 0.90 / 0.70 thresholds (higher is better)', () => {
    expect(metricStatus(withValue(50))).toBe('on_track'); // 1.00
    expect(metricStatus(withValue(45))).toBe('on_track'); // 0.90 boundary
    expect(metricStatus(withValue(44))).toBe('at_risk'); // 0.88
    expect(metricStatus(withValue(35))).toBe('at_risk'); // 0.70 boundary
    expect(metricStatus(withValue(34))).toBe('off_track'); // 0.68
  });

  it('works when lower is better', () => {
    const m = { direction: 'lower_better' as const, baseline: 100, target: 0 };
    expect(metricStatus(withValue(50, '2026-01-06', m))).toBe('on_track');
    expect(metricStatus(withValue(60, '2026-01-06', m))).toBe('at_risk'); // 0.80
    expect(metricStatus(withValue(80, '2026-01-06', m))).toBe('off_track'); // 0.40
  });

  it('measuring beyond the target is on track', () => {
    expect(metricStatus(withValue(150))).toBe('on_track');
  });

  it('when expected equals baseline: on track unless actual is worse than baseline', () => {
    const atStart = (v: number, over: Partial<Metric> = {}) => withValue(v, '2026-01-01', over);
    expect(metricStatus(atStart(0))).toBe('on_track');
    expect(metricStatus(atStart(5))).toBe('on_track');
    expect(metricStatus(atStart(-1))).toBe('off_track');
    const lower = { direction: 'lower_better' as const, baseline: 100, target: 0 };
    expect(metricStatus(atStart(101, lower))).toBe('off_track');
    expect(metricStatus(atStart(99, lower))).toBe('on_track');
  });

  it('clamps measurements dated before start / after end', () => {
    expect(expectedAt(base, '2025-12-01')).toBe(0);
    expect(expectedAt(base, '2027-01-01')).toBe(100);
  });

  it('uses the latest value by date, regardless of array order', () => {
    const m: Metric = {
      ...base,
      values: [
        { id: 'late', value: 50, measuredOn: '2026-01-06' },
        { id: 'early', value: 0, measuredOn: '2026-01-02' },
      ],
    };
    expect(metricStatus(m)).toBe('on_track');
  });
});

// --- roll-up ---------------------------------------------------------------------------------

const metricItem = (id: string, value?: number): Item => ({
  id,
  section: 'metrics',
  order: 0,
  title: id,
  metric: value === undefined ? { ...base } : withValue(value),
});
const item = (id: string, section: Item['section']): Item => ({ id, section, order: 0, title: id });
const GOOD = 50;
const AT_RISK = 40;
const BAD = 10;

const matrix = (items: Item[], links: Link[]): Matrix => ({ items, links });

describe('roll-up', () => {
  it('worst status wins at the strongest level', () => {
    const m = matrix(
      [item('p', 'priorities'), metricItem('m1', GOOD), metricItem('m2', BAD)],
      [
        { a: 'p', b: 'm1', level: 'strong' },
        { a: 'p', b: 'm2', level: 'strong' },
      ],
    );
    expect(computeStatuses(m).p).toBe('off_track');
  });

  it('only the strongest link level present counts', () => {
    const m = matrix(
      [item('p', 'priorities'), metricItem('m1', GOOD), metricItem('m2', BAD)],
      [
        { a: 'p', b: 'm1', level: 'strong' },
        { a: 'p', b: 'm2', level: 'medium' },
      ],
    );
    expect(computeStatuses(m).p).toBe('on_track');
  });

  it('no_data children are ignored, so a weaker level can take over', () => {
    const m = matrix(
      [item('p', 'priorities'), metricItem('m1'), metricItem('m2', AT_RISK)],
      [
        { a: 'p', b: 'm1', level: 'strong' },
        { a: 'p', b: 'm2', level: 'weak' },
      ],
    );
    expect(computeStatuses(m).p).toBe('at_risk');
  });

  it('is no_data without links, or when every child has no data', () => {
    expect(computeStatuses(matrix([item('p', 'priorities')], [])).p).toBe('no_data');
    const m = matrix([item('p', 'priorities'), metricItem('m1')], [{ a: 'p', b: 'm1', level: 'strong' }]);
    expect(computeStatuses(m).p).toBe('no_data');
  });

  it('uses the override of a child instead of its computed status', () => {
    const m = matrix(
      [item('p', 'priorities'), { ...metricItem('m1', BAD), statusOverride: { value: 'on_track', reason: 'x', at: '' } }],
      [{ a: 'p', b: 'm1', level: 'strong' }],
    );
    expect(computeStatuses(m).p).toBe('on_track');
  });

  it('an override does not change the computed status of the item itself', () => {
    const m = matrix([{ ...metricItem('m1', BAD), statusOverride: { value: 'on_track', reason: 'x', at: '' } }], []);
    expect(computeStatuses(m).m1).toBe('off_track');
  });

  it('rolls up through annual and goals', () => {
    const m = matrix(
      [item('g', 'goals'), item('a', 'annual'), item('p', 'priorities'), metricItem('m', BAD)],
      [
        { a: 'g', b: 'a', level: 'strong' },
        { a: 'a', b: 'p', level: 'strong' },
        { a: 'p', b: 'm', level: 'strong' },
      ],
    );
    const s = computeStatuses(m);
    expect([s.p, s.a, s.g]).toEqual(['off_track', 'off_track', 'off_track']);
  });

  it('ignores goal-metric links and owners', () => {
    const m = matrix(
      [item('g', 'goals'), metricItem('m', BAD), item('o', 'owners')],
      [{ a: 'g', b: 'm', level: 'strong' }],
    );
    const s = computeStatuses(m);
    expect(s.g).toBe('no_data');
    expect(s.o).toBeUndefined();
  });

  it('sample data: lagging M1 turns P1, P2 and A2 red; M3 chain is amber', () => {
    const m = createSampleMatrix();
    const s = computeStatuses(m);
    expect(s['metric-1']).toBe('off_track');
    expect(s['prio-1']).toBe('off_track'); // medium link only
    expect(s['prio-2']).toBe('off_track');
    expect(s['annual-2']).toBe('off_track');
    expect(s['metric-2']).toBe('on_track');
    expect(s['metric-3']).toBe('at_risk');
    expect(s['goal-2']).toBe('at_risk');
    expect(s['annual-4']).toBe('no_data');
  });
});
