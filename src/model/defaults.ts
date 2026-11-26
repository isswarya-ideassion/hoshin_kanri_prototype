import type { Metric } from './types';

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so "today" is right late in the evening). */
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** A blank metric for the current calendar year; the user edits the numbers afterwards. */
export function defaultMetric(): Metric {
  const year = new Date().getFullYear();
  return {
    unit: '',
    direction: 'higher_better',
    baseline: 0,
    target: 100,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    values: [],
  };
}
