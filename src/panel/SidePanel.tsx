import { useState } from 'react';
import type { Dispatch } from 'react';
import type { HealthWarning } from '../model/health';
import type { Action } from '../model/reducer';
import type { Item, Matrix, SectionKey, Status } from '../model/types';
import { LEVEL_LABEL, SECTIONS } from '../model/types';
import { defaultMetric, newId } from '../model/defaults';
import { itemsBySection, linksOf, otherEnd, positionalLabel, itemById } from '../model/selectors';
import { ConfirmDialog } from './ConfirmDialog';
import { HealthPanel } from './HealthPanel';
import { ItemForm } from './ItemForm';
import { MetricEditor } from './MetricEditor';
import { StatusOverride } from './StatusOverride';

interface Props {
  matrix: Matrix;
  statuses: Record<string, Status>;
  selected: Item | null;
  draftSection: SectionKey | null;
  warnings: HealthWarning[];
  open: boolean; // narrow screens: panel is a drawer
  dispatch: Dispatch<Action>;
  onSelect: (id: string | null) => void;
  onCloseDraft: () => void;
  onClose: () => void;
}

export function SidePanel({ matrix, statuses, selected, draftSection, warnings, open, dispatch, onSelect, onCloseDraft, onClose }: Props) {
  return (
    <aside className={open ? 'panel open' : 'panel'}>
      <button className="panel-close" onClick={onClose} aria-label="Close panel">
        ✕
      </button>
      {draftSection ? (
        <DraftForm key={draftSection} section={draftSection} matrix={matrix} dispatch={dispatch} onSelect={onSelect} onCancel={onCloseDraft} />
      ) : selected ? (
        <ItemEditor key={selected.id} item={selected} matrix={matrix} statuses={statuses} dispatch={dispatch} onSelect={onSelect} />
      ) : (
        <HealthPanel warnings={warnings} onSelect={onSelect} />
      )}
    </aside>
  );
}

/** Form for a not-yet-created item. The item only exists once it is saved with a title. */
function DraftForm({ section, matrix, dispatch, onSelect, onCancel }: { section: SectionKey; matrix: Matrix; dispatch: Dispatch<Action>; onSelect: (id: string) => void; onCancel: () => void }) {
  const cfg = SECTIONS[section];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [touched, setTouched] = useState(false);
  const nextLabel = `${cfg.prefix}${itemsBySection(matrix, section).length + 1}`;

  const save = () => {
    if (!title.trim()) {
      setTouched(true);
      return;
    }
    const id = newId(section);
    dispatch({
      type: 'addItem',
      item: {
        id,
        section,
        title: title.trim(),
        description: description.trim() || undefined,
        dueDate: dueDate || undefined,
        ...(section === 'metrics' ? { metric: defaultMetric() } : {}),
        ...(section === 'owners' ? { ownerType: 'user' as const } : {}),
      },
    });
    onSelect(id);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h3>
        New {cfg.singular} <span className="muted">({nextLabel})</span>
      </h3>
      <label>
        Title (required)
        <input autoFocus value={title} aria-invalid={touched && !title.trim()} onChange={(e) => setTitle(e.target.value)} />
        {touched && !title.trim() && <span className="error">A title is required.</span>}
      </label>
      <label>
        Description
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Due date
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      {section === 'metrics' && <p className="muted">Unit, baseline, target and values can be set after saving.</p>}
      <div className="row">
        <button type="submit" className="primary">
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function ItemEditor({ item, matrix, statuses, dispatch, onSelect }: { item: Item; matrix: Matrix; statuses: Record<string, Status>; dispatch: Dispatch<Action>; onSelect: (id: string | null) => void }) {
  const [confirming, setConfirming] = useState(false);
  const cfg = SECTIONS[item.section];
  const list = itemsBySection(matrix, item.section);
  const label = positionalLabel(matrix, item.id);
  const links = linksOf(matrix, item.id);

  return (
    <div>
      <h3>
        {label} <span className="muted">· {cfg.singular}</span>
      </h3>
      <ItemForm
        item={item}
        label={label}
        isFirst={list[0]?.id === item.id}
        isLast={list[list.length - 1]?.id === item.id}
        dispatch={dispatch}
        onDelete={() => setConfirming(true)}
      />
      {item.section !== 'owners' && (
        <StatusOverride key={item.id} item={item} computed={statuses[item.id] ?? 'no_data'} dispatch={dispatch} />
      )}
      {item.section === 'metrics' &&
        (item.metric ? (
          <MetricEditor item={item} metric={item.metric} dispatch={dispatch} />
        ) : (
          <button onClick={() => dispatch({ type: 'updateItem', id: item.id, patch: { metric: defaultMetric() } })}>
            Set up metric
          </button>
        ))}
      <section>
        <h4>Links ({links.length})</h4>
        {links.length === 0 ? (
          <p className="muted">No links. Click cells in the matrix to link this item.</p>
        ) : (
          <ul className="links">
            {links.map((l) => {
              const other = otherEnd(l, item.id);
              return (
                <li key={other}>
                  <button className="link" onClick={() => onSelect(other)}>
                    {positionalLabel(matrix, other)} {itemById(matrix, other)?.title}
                  </button>{' '}
                  <span className="muted">({LEVEL_LABEL[l.level]})</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {confirming && (
        <ConfirmDialog
          title={`Delete ${label}?`}
          confirmLabel="Delete"
          danger
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onSelect(null);
            dispatch({ type: 'deleteItem', id: item.id });
          }}
        >
          <p>
            “{item.title}” will be deleted.{' '}
            {links.length > 0 ? `These ${links.length} link(s) will be removed too:` : 'It has no links.'}
          </p>
          {links.length > 0 && (
            <ul>
              {links.map((l) => {
                const other = otherEnd(l, item.id);
                return (
                  <li key={other}>
                    {label} ↔ {positionalLabel(matrix, other)} ({LEVEL_LABEL[l.level]})
                  </li>
                );
              })}
            </ul>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
