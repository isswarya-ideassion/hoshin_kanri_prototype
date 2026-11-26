import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Metric } from '../model/types';
import { BRAND } from '../matrix/colors';

const t = (d: string) => new Date(d + 'T00:00:00Z').getTime();
const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** First-of-month ticks across the period, thinned to at most ~6. */
function monthTicks(start: number, end: number): number[] {
  const ticks: number[] = [];
  const d = new Date(start);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  while (d.getTime() <= end) {
    if (d.getTime() >= start) ticks.push(d.getTime());
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  const step = Math.max(1, Math.ceil(ticks.length / 6));
  return ticks.filter((_, i) => i % step === 0);
}

/** Actual measurements against the straight-line expected path from baseline to target. */
export function TrendChart({ metric }: { metric: Metric }) {
  const start = t(metric.startDate);
  const end = t(metric.endDate);
  if (!(end > start)) return <p className="muted">Set a valid period to see the trend chart.</p>;

  const expected = [
    { t: start, v: metric.baseline },
    { t: end, v: metric.target },
  ];
  const actual = [...metric.values]
    .sort((a, b) => t(a.measuredOn) - t(b.measuredOn))
    .map((v) => ({ t: t(v.measuredOn), v: v.value }));

  return (
    <ResponsiveContainer width="100%" height={190}>
      <LineChart margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d9dee5" />
        <XAxis
          type="number"
          dataKey="t"
          scale="time"
          domain={[start, end]}
          ticks={monthTicks(start, end)}
          tickFormatter={fmtDate}
          fontSize={11}
        />
        <YAxis domain={['auto', 'auto']} width={48} fontSize={11} />
        <Tooltip
          labelFormatter={(ms) => fmtDate(Number(ms))}
          formatter={(v) => [`${v} ${metric.unit}`.trim()]}
        />
        <Legend verticalAlign="bottom" height={22} iconSize={10} wrapperStyle={{ fontSize: 11 }} />
        <Line
          data={expected}
          dataKey="v"
          name="Expected"
          stroke="#7a8696"
          strokeDasharray="5 4"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          data={actual}
          dataKey="v"
          name="Actual"
          stroke={BRAND}
          strokeWidth={2}
          dot={{ r: 3 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
