import type { HealthWarning } from '../model/health';

interface Props {
  warnings: HealthWarning[];
  onSelect: (id: string) => void;
}

export function HealthPanel({ warnings, onSelect }: Props) {
  return (
    <section>
      <h3>Health checks</h3>
      {warnings.length === 0 ? (
        <p className="ok">✓ No issues found.</p>
      ) : (
        <ul className="warnings">
          {warnings.map((w, i) => (
            <li key={i}>
              <button className="link" onClick={() => onSelect(w.itemId)}>
                ⚠ {w.message}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted">Click a warning to select the item. Click an item in the matrix to edit it.</p>
    </section>
  );
}
