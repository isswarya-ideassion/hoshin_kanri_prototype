import { useState } from 'react';
import type { Dispatch } from 'react';
import type { Action } from '../model/reducer';
import type { Item } from '../model/types';
import { SECTIONS } from '../model/types';

interface Props {
  item: Item;
  label: string;
  isFirst: boolean;
  isLast: boolean;
  dispatch: Dispatch<Action>;
  onDelete: () => void;
}

/** Edits apply immediately; an empty title is rejected (and shown as an error) instead of saved. */
export function ItemForm({ item, label, isFirst, isLast, dispatch, onDelete }: Props) {
  const [title, setTitle] = useState(item.title);
  const titleMissing = title.trim() === '';
  const cfg = SECTIONS[item.section];

  return (
    <section>
      <div className="grid-title">
        <label>
          Title (required)
          <input
            value={title}
            aria-invalid={titleMissing}
            onChange={(e) => {
              setTitle(e.target.value);
              if (e.target.value.trim()) dispatch({ type: 'updateItem', id: item.id, patch: { title: e.target.value } });
            }}
            onBlur={() => titleMissing && setTitle(item.title)}
          />
          {titleMissing && <span className="error">A title is required.</span>}
        </label>
      </div>
      <label>
        Description
        <textarea
          rows={3}
          value={item.description ?? ''}
          onChange={(e) => dispatch({ type: 'updateItem', id: item.id, patch: { description: e.target.value } })}
        />
      </label>
      <label>
        Due date
        <input
          type="date"
          value={item.dueDate ?? ''}
          onChange={(e) => dispatch({ type: 'updateItem', id: item.id, patch: { dueDate: e.target.value || undefined } })}
        />
      </label>
      <div className="row">
        <span className="muted">
          Position {label} (1 = nearest the centre of the {cfg.singular} stack)
        </span>
        <button
          className="icon"
          disabled={isFirst}
          title="Move towards the centre"
          aria-label="Move up"
          onClick={() => dispatch({ type: 'moveItem', id: item.id, dir: 'up' })}
        >
          ▲
        </button>
        <button
          className="icon"
          disabled={isLast}
          title="Move away from the centre"
          aria-label="Move down"
          onClick={() => dispatch({ type: 'moveItem', id: item.id, dir: 'down' })}
        >
          ▼
        </button>
      </div>
      <button className="danger" onClick={onDelete}>
        Delete {cfg.singular}…
      </button>
    </section>
  );
}
