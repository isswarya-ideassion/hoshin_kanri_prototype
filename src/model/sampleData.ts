import type { Item, Link, Matrix, Metric, SectionKey } from './types';

const item = (id: string, section: SectionKey, order: number, title: string, extra: Partial<Item> = {}): Item => ({
  id,
  section,
  order,
  title,
  ...extra,
});

/** Metric for 2026 with monthly values measured on each month end (Jan–Jun). */
const metric = (
  key: string,
  unit: string,
  direction: Metric['direction'],
  baseline: number,
  target: number,
  monthly: number[],
): Metric => {
  const monthEnds = ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-30'];
  return {
    unit,
    direction,
    baseline,
    target,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    values: monthly.map((value, i) => ({ id: `${key}-v${i + 1}`, value, measuredOn: monthEnds[i] })),
  };
};

export function createSampleMatrix(): Matrix {
  const items: Item[] = [
    item('goal-1', 'goals', 0, 'Be #1 grocery delivery brand in our 5 cities by 2029'),
    item('goal-2', 'goals', 1, 'Double revenue to ₹500 Cr'),

    item('annual-1', 'annual', 0, 'Grow active customers 40%'),
    item('annual-2', 'annual', 1, 'Cut delivery time from 45 to 25 min'),
    item('annual-3', 'annual', 2, 'Halve order errors'),
    item('annual-4', 'annual', 3, 'Launch in one new city'),

    item('prio-1', 'priorities', 0, 'Open 6 dark stores'),
    item('prio-2', 'priorities', 1, 'Rebuild route-optimisation system'),
    item('prio-3', 'priorities', 2, 'Launch loyalty program'),
    item('prio-4', 'priorities', 3, 'Barcode scanning at packing'),

    // M1 deliberately lags (≈41 min in June vs ≈35 expected) so the roll-up shows red.
    item('metric-1', 'metrics', 0, 'Avg delivery time', {
      metric: metric('m1', 'min', 'lower_better', 45, 25, [45, 44.5, 43.5, 42.5, 41.8, 41]),
    }),
    item('metric-2', 'metrics', 1, 'Monthly active customers', {
      metric: metric('m2', 'customers', 'higher_better', 100000, 140000, [102000, 106000, 111000, 114000, 118000, 121000]),
    }),
    // M3 is slightly behind plan (at risk).
    item('metric-3', 'metrics', 2, 'Order error rate', {
      metric: metric('m3', '%', 'lower_better', 3, 1.5, [3, 2.9, 2.8, 2.65, 2.55, 2.45]),
    }),
    item('metric-4', 'metrics', 3, 'Repeat purchase rate', {
      metric: metric('m4', '%', 'higher_better', 45, 60, [45.5, 47, 48.5, 50, 51.5, 52.6]),
    }),

    item('owner-1', 'owners', 0, 'Priya (Ops)', { ownerType: 'user' }),
    item('owner-2', 'owners', 1, 'Arjun (Tech)', { ownerType: 'user' }),
    item('owner-3', 'owners', 2, 'Kavya (Marketing)', { ownerType: 'user' }),
    item('owner-4', 'owners', 3, 'Ravi (Warehouse)', { ownerType: 'user' }),
  ];

  const links: Link[] = [
    { a: 'goal-1', b: 'annual-1', level: 'strong' },
    { a: 'goal-1', b: 'annual-4', level: 'strong' },
    { a: 'goal-2', b: 'annual-3', level: 'medium' },
    { a: 'annual-2', b: 'prio-1', level: 'strong' },
    { a: 'annual-2', b: 'prio-2', level: 'strong' },
    { a: 'annual-1', b: 'prio-3', level: 'strong' },
    { a: 'annual-3', b: 'prio-4', level: 'strong' },
    { a: 'prio-1', b: 'metric-1', level: 'medium' },
    { a: 'prio-2', b: 'metric-1', level: 'strong' },
    { a: 'prio-4', b: 'metric-3', level: 'strong' },
    { a: 'prio-3', b: 'metric-2', level: 'strong' },
    { a: 'prio-3', b: 'metric-4', level: 'strong' },
    { a: 'goal-1', b: 'metric-2', level: 'strong' },
    { a: 'prio-1', b: 'owner-1', level: 'lead' },
    { a: 'prio-2', b: 'owner-2', level: 'lead' },
    { a: 'prio-3', b: 'owner-3', level: 'lead' },
    { a: 'prio-4', b: 'owner-4', level: 'lead' },
    { a: 'prio-4', b: 'owner-2', level: 'support' },
  ];

  return { items, links };
}
