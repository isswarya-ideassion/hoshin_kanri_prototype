import { useState } from 'react';
import type { Dispatch } from 'react';
import type { Action } from '../model/reducer';
import type { Item, Metric } from '../model/types';
import { newId, todayIso } from '../model/defaults';
import { expectedAt, latestValue, metricPerformance } from '../model/status';
import { TrendChart } from './TrendChart';

/** Number input that keeps its own text while typing and only reports valid numbers. */
function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    // The underlying value changed from elsewhere (e.g. another item was selected).
    setLast(value);
    setText(String(value));
  }
  return (
    <label>
      {label}
      <input
        type="number"
        step="any"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = e.target.valueAsNumber;
          if (Number.isFinite(n)) {
            setLast(n);
            onChange(n);
          }
        }}
      />
    </label>
  );
}

interface Props {
  item: Item;
  metric: Metric;
  dispatch: Dispatch<Action>;
}

export function MetricEditor({ item, metric, dispatch }: Props) {
  const patch = (p: Partial<Metric>) => dispatch({ type: 'updateItem', id: item.id, patch: { metric: { ...metric, ...p } } });

  const [value, setValue] = useState('');
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState('');
  const canAdd = value.trim() !== '' && Number.isFinite(Number(value)) && date !== '';

  const latest = latestValue(metric);
  const perf = metricPerformance(metric);
  const sorted = [...metric.values].sort((a, b) => b.measuredOn.localeCompare(a.measuredOn));

  return (
    <section>
      <h4>Metric</h4>
      <div className="grid2">
        <label>
          Unit
          <input value={metric.unit} onChange={(e) => patch({ unit: e.target.value })} placeholder="e.g. min, %" />
        </label>
        <label>
          Direction
          <select
            value={metric.direction}
            onChange={(e) => patch({ direction: e.target.value as Metric['direction'] })}
          >
            <option value="higher_better">Higher is better</option>
            <option value="lower_better">Lower is better</option>
          </select>
        </label>
        <NumField label="Baseline" value={metric.baseline} onChange={(n) => patch({ baseline: n })} />
        <NumField label="Target" value={metric.target} onChange={(n) => patch({ target: n })} />
        <label>
          Period start
          <input
            type="date"
            value={metric.startDate}
            onChange={(e) => e.target.value && patch({ startDate: e.target.value })}
          />
        </label>
        <label>
          Period end
          <input
            type="date"
            value={metric.endDate}
            onChange={(e) => e.target.value && patch({ endDate: e.target.value })}
          />
        </label>
      </div>

      {latest && (
        <p className="muted">
          Latest {latest.value} {metric.unit} on {latest.measuredOn}; expected{' '}
          {Math.round(expectedAt(metric, latest.measuredOn) * 100) / 100}
          {perf !== undefined && <> → performance {Math.round(perf * 100)}%</>}.
        </p>
      )}

      <TrendChart metric={metric} />

      <h4>Add a value</h4>
      <form
        className="grid3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canAdd) return;
          dispatch({
            type: 'addMetricValue',
            id: item.id,
            value: { id: newId('val'), value: Number(value), measuredOn: date, note: note.trim() || undefined },
          });
          setValue('');
          setNote('');
        }}
      >
        <label>
          Value
          <input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <label>
          Measured on
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Note
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="primary" disabled={!canAdd}>
          Add value
        </button>
      </form>

      {sorted.length > 0 && (
        <table className="values">
          <thead>
            <tr>
              <th>Date</th>
              <th>Value</th>
              <th>Note</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr key={v.id}>
                <td>{v.measuredOn}</td>
                <td>
                  {v.value} {metric.unit}
                </td>
                <td>{v.note}</td>
                <td>
                  <button
                    className="icon"
                    title="Delete value"
                    aria-label={`Delete value from ${v.measuredOn}`}
                    onClick={() => dispatch({ type: 'deleteMetricValue', id: item.id, valueId: v.id })}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
