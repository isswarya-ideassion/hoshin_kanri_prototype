import { useState } from 'react';
import type { Dispatch } from 'react';
import type { Action } from '../model/reducer';
import type { Item, Status } from '../model/types';
import { STATUS_LABEL } from '../model/types';
import { STATUS_COLOR } from '../matrix/colors';

const OPTIONS: Status[] = ['on_track', 'at_risk', 'off_track', 'no_data'];

interface Props {
  item: Item;
  computed: Status;
  dispatch: Dispatch<Action>;
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className="badge">
      <i className="legend-dot" style={{ background: STATUS_COLOR[status] }} />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Shows the calculated status and lets the user replace it with a manual one — a reason is required. */
export function StatusOverride({ item, computed, dispatch }: Props) {
  const [value, setValue] = useState<Status>(item.statusOverride?.value ?? 'at_risk');
  const [reason, setReason] = useState('');
  const override = item.statusOverride;

  return (
    <section>
      <h4>Status</h4>
      <p>
        Calculated: <StatusBadge status={computed} />
      </p>
      {override ? (
        <div className="override-box">
          <p>
            Manual override: <StatusBadge status={override.value} />
          </p>
          <p className="muted">
            “{override.reason}” — set {new Date(override.at).toLocaleDateString()}
          </p>
          <button onClick={() => dispatch({ type: 'clearOverride', id: item.id })}>Remove override</button>
        </div>
      ) : (
        <div className="override-form">
          <label>
            Override status
            <select value={value} onChange={(e) => setValue(e.target.value as Status)}>
              {OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reason (required)
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button
            disabled={!reason.trim()}
            onClick={() => {
              dispatch({
                type: 'setOverride',
                id: item.id,
                value,
                reason: reason.trim(),
                at: new Date().toISOString(),
              });
              setReason('');
            }}
          >
            Set override
          </button>
        </div>
      )}
    </section>
  );
}
