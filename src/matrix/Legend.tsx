import { STATUS_COLOR } from './colors';
import { STATUS_LABEL } from '../model/types';
import type { Status } from '../model/types';

const STATUSES: Status[] = ['on_track', 'at_risk', 'off_track', 'no_data'];

export function Legend() {
  return (
    <div className="legend" data-nopan>
      <div className="legend-row">
        <strong>Link strength</strong>
        <span>● strong</span>
        <span>○ medium</span>
        <span>△ weak</span>
      </div>
      <div className="legend-row">
        <strong>Owners</strong>
        <span>L lead</span>
        <span>S support</span>
        <span>I informed</span>
      </div>
      <div className="legend-row">
        <strong>Status</strong>
        {STATUSES.map((s) => (
          <span key={s}>
            <i className="legend-dot" style={{ background: STATUS_COLOR[s] }} />
            {STATUS_LABEL[s]}
          </span>
        ))}
        <span>
          <i className="legend-dot legend-ring" />
          manual override
        </span>
      </div>
      <div className="legend-note">Shaded cells (goals × metrics) are informational only.</div>
    </div>
  );
}
