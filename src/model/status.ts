import type { Item, LinkLevel, Matrix, Metric, SectionKey, Status } from './types';
import { GRID_LEVELS } from './selectors';

const toTime = (d: string) => new Date(d + 'T00:00:00Z').getTime();

/** Value the metric should have reached by `date` on a straight line baseline → target. */
export function expectedAt(metric: Metric, date: string): number {
  const start = toTime(metric.startDate);
  const end = toTime(metric.endDate);
  const span = end - start;
  const t = span <= 0 ? 1 : Math.min(1, Math.max(0, (toTime(date) - start) / span));
  return metric.baseline + t * (metric.target - metric.baseline);
}

export function latestValue(metric: Metric) {
  return metric.values.reduce<Metric['values'][number] | undefined>(
    (best, v) => (!best || toTime(v.measuredOn) >= toTime(best.measuredOn) ? v : best),
    undefined,
  );
}

/** performance = (actual − baseline) / (expected − baseline); undefined when there is no value or no movement expected. */
export function metricPerformance(metric: Metric): number | undefined {
  const latest = latestValue(metric);
  if (!latest) return undefined;
  const expected = expectedAt(metric, latest.measuredOn);
  if (expected === metric.baseline) return undefined;
  return (latest.value - metric.baseline) / (expected - metric.baseline);
}

export function metricStatus(metric: Metric): Status {
  const latest = latestValue(metric);
  if (!latest) return 'no_data';
  const expected = expectedAt(metric, latest.measuredOn);
  if (expected === metric.baseline) {
    const worse =
      metric.direction === 'higher_better' ? latest.value < metric.baseline : latest.value > metric.baseline;
    return worse ? 'off_track' : 'on_track';
  }
  const perf = (latest.value - metric.baseline) / (expected - metric.baseline);
  if (perf >= 0.9) return 'on_track';
  if (perf >= 0.7) return 'at_risk';
  return 'off_track';
}

const SEVERITY: Record<Status, number> = { no_data: -1, on_track: 0, at_risk: 1, off_track: 2 };

/** Worst of the given statuses, ignoring no_data. */
export function worstStatus(statuses: Status[]): Status {
  return statuses.reduce<Status>((w, s) => (SEVERITY[s] > SEVERITY[w] ? s : w), 'no_data');
}

export function effectiveStatus(item: Item, computed: Record<string, Status>): Status {
  return item.statusOverride?.value ?? computed[item.id] ?? 'no_data';
}

/** Which section's items roll up into a given section. */
const CHILD_SECTION: Partial<Record<SectionKey, SectionKey>> = {
  priorities: 'metrics',
  annual: 'priorities',
  goals: 'annual',
};

/**
 * Computed (pre-override) status for every item that has one. Overrides are applied to children
 * when rolling up, but never to the item's own computed value.
 */
export function computeStatuses(matrix: Matrix): Record<string, Status> {
  const byId = new Map(matrix.items.map((i) => [i.id, i]));
  const result: Record<string, Status> = {};

  for (const item of matrix.items) {
    if (item.section === 'metrics') result[item.id] = item.metric ? metricStatus(item.metric) : 'no_data';
  }

  const rollUp = (parentSection: SectionKey) => {
    const childSection = CHILD_SECTION[parentSection]!;
    for (const parent of matrix.items.filter((i) => i.section === parentSection)) {
      // Child statuses grouped by link level; no_data children are dropped before picking the level.
      const byLevel = new Map<LinkLevel, Status[]>();
      for (const l of matrix.links) {
        const otherId = l.a === parent.id ? l.b : l.b === parent.id ? l.a : undefined;
        const child = otherId ? byId.get(otherId) : undefined;
        if (!child || child.section !== childSection) continue;
        const s = effectiveStatus(child, result);
        if (s === 'no_data') continue;
        byLevel.set(l.level, [...(byLevel.get(l.level) ?? []), s]);
      }
      const level = GRID_LEVELS.find((lv) => byLevel.has(lv));
      result[parent.id] = level ? worstStatus(byLevel.get(level)!) : 'no_data';
    }
  };

  rollUp('priorities');
  rollUp('annual');
  rollUp('goals');
  return result;
}
