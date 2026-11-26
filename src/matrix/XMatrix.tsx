import { useMemo, useRef } from 'react';
import type { Item, Matrix, SectionKey, Status } from '../model/types';
import { SECTIONS } from '../model/types';
import { itemsBySection } from '../model/selectors';
import { effectiveStatus } from '../model/status';
import { BRAND } from './colors';
import { CornerGrid } from './CornerGrid';
import { ItemBar } from './ItemBar';
import { Legend } from './Legend';
import { CENTER_H, CENTER_W, computeLayout, countsOf } from './layout';
import { FONT_FAMILY } from './truncate';
import { usePanZoom } from './usePanZoom';

interface Props {
  matrix: Matrix;
  statuses: Record<string, Status>;
  selectedId: string | null;
  /** Items in the active thread (hover or selection); null when nothing is active. */
  thread: Set<string> | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null, pointerType: string) => void;
  onCycle: (x: string, y: string) => void;
  onAdd: (section: SectionKey) => void;
}

/** The whole X-matrix. Pure rendering of `matrix` — no state of its own beyond the view transform. */
export function XMatrix({ matrix, statuses, selectedId, thread, onSelect, onHover, onCycle, onAdd }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const counts = countsOf(matrix);
  const L = computeLayout(counts); // cheap; pan/zoom only depends on the resulting width/height numbers
  const { view, fit, zoomBy, handlers } = usePanZoom(containerRef, L.width, L.height);

  const lists = useMemo(
    () => ({
      goals: itemsBySection(matrix, 'goals'),
      annual: itemsBySection(matrix, 'annual'),
      priorities: itemsBySection(matrix, 'priorities'),
      metrics: itemsBySection(matrix, 'metrics'),
      owners: itemsBySection(matrix, 'owners'),
    }),
    [matrix],
  );

  const dimmed = (id: string) => thread !== null && !thread.has(id);

  const bar = (item: Item, index: number, transform: string, length: number) => (
    <ItemBar
      key={item.id}
      item={item}
      label={`${SECTIONS[item.section].prefix}${index + 1}`}
      status={item.section === 'owners' ? undefined : effectiveStatus(item, statuses)}
      transform={transform}
      length={length}
      dimmed={dimmed(item.id)}
      selected={item.id === selectedId}
      onSelect={onSelect}
      onHover={onHover}
    />
  );

  const colTransform = (section: 'annual' | 'metrics' | 'owners', i: number) =>
    `translate(${L.colX(section, i)} ${L.cBottom}) rotate(-90)`;
  const rowTransform = (section: 'priorities' | 'goals', i: number) =>
    `translate(${L.cLeft} ${L.rowY(section, i)})`;

  // A section label inside the X. Disabled (grey, with an explanation) once the section is full.
  const label = (section: SectionKey, x: number, y: number, anchor: 'start' | 'middle' | 'end') => {
    const cfg = SECTIONS[section];
    const full = lists[section].length >= cfg.max;
    return (
      <text
        key={section}
        className={full ? 'x-label x-label-disabled' : 'x-label'}
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={16}
        fontWeight={700}
        fill={full ? '#aab2bd' : BRAND}
        fontFamily={FONT_FAMILY}
        onClick={(e) => {
          e.stopPropagation();
          if (!full) onAdd(section);
        }}
      >
        <title>{full ? `Maximum of ${cfg.max} ${cfg.label.toLowerCase()} reached` : `Add ${cfg.singular}`}</title>
        {cfg.label}
      </text>
    );
  };

  return (
    <div className="matrix-pane">
    <div className="canvas" ref={containerRef} {...handlers}>
      <svg width="100%" height="100%" onClick={() => onSelect(null)} role="img" aria-label="Hoshin Kanri X-matrix">
        <defs>
          <clipPath id="x-clip">
            <rect x={L.cLeft} y={L.cTop} width={CENTER_W} height={CENTER_H} />
          </clipPath>
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {/* Item bars */}
          {lists.priorities.map((it, i) => bar(it, i, rowTransform('priorities', i), CENTER_W))}
          {lists.goals.map((it, i) => bar(it, i, rowTransform('goals', i), CENTER_W))}
          {lists.annual.map((it, i) => bar(it, i, colTransform('annual', i), CENTER_H))}
          {lists.metrics.map((it, i) => bar(it, i, colTransform('metrics', i), CENTER_H))}
          {lists.owners.map((it, i) => bar(it, i, colTransform('owners', i), CENTER_H))}

          {/* Corner grids */}
          <CornerGrid
            matrix={matrix}
            rows={lists.goals}
            cols={lists.annual}
            cellX={(j) => L.colX('annual', j)}
            cellY={(i) => L.rowY('goals', i)}
            thread={thread}
            onCycle={onCycle}
          />
          <CornerGrid
            matrix={matrix}
            rows={lists.priorities}
            cols={lists.annual}
            cellX={(j) => L.colX('annual', j)}
            cellY={(i) => L.rowY('priorities', i)}
            thread={thread}
            onCycle={onCycle}
          />
          <CornerGrid
            matrix={matrix}
            rows={lists.priorities}
            cols={lists.metrics}
            cellX={(j) => L.colX('metrics', j)}
            cellY={(i) => L.rowY('priorities', i)}
            thread={thread}
            onCycle={onCycle}
          />
          <CornerGrid
            matrix={matrix}
            rows={lists.priorities}
            cols={lists.owners}
            cellX={(j) => L.colX('owners', j)}
            cellY={(i) => L.rowY('priorities', i)}
            thread={thread}
            onCycle={onCycle}
          />
          <CornerGrid
            matrix={matrix}
            rows={lists.goals}
            cols={lists.metrics}
            cellX={(j) => L.colX('metrics', j)}
            cellY={(i) => L.rowY('goals', i)}
            thread={thread}
            informational
            onCycle={onCycle}
          />

          {/* Centre square with the X */}
          <rect x={L.cLeft} y={L.cTop} width={CENTER_W} height={CENTER_H} fill="#fff" />
          <g clipPath="url(#x-clip)">
            <line x1={L.cLeft} y1={L.cTop} x2={L.cRight} y2={L.cBottom} stroke={BRAND} strokeWidth={3} />
            <line x1={L.cRight} y1={L.cTop} x2={L.cLeft} y2={L.cBottom} stroke={BRAND} strokeWidth={3} />
          </g>
          <rect
            x={L.cLeft}
            y={L.cTop}
            width={CENTER_W}
            height={CENTER_H}
            fill="none"
            stroke={BRAND}
            strokeWidth={3}
          />

          {/* Section labels */}
          {label('priorities', L.cx, L.cTop + 50, 'middle')}
          {label('annual', L.cLeft + 14, L.cy, 'start')}
          {label('metrics', L.cRight - 14, L.cy, 'end')}
          {label('goals', L.cx, L.cBottom - 44, 'middle')}
          {label('owners', L.ownersLabel.x, L.ownersLabel.y, 'middle')}
        </g>
      </svg>

      <div className="zoom-controls" data-nopan>
        <button onClick={() => zoomBy(1 / 1.25)} aria-label="Zoom out" title="Zoom out">
          −
        </button>
        <span className="zoom-level">{Math.round(view.k * 100)}%</span>
        <button onClick={() => zoomBy(1.25)} aria-label="Zoom in" title="Zoom in (or Ctrl+scroll)">
          +
        </button>
        <button onClick={fit} title="Fit to screen">
          Fit
        </button>
      </div>
    </div>
    <Legend />
    </div>
  );
}
