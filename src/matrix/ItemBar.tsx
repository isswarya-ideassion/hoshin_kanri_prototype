import { useMemo } from 'react';
import type { Item, Status } from '../model/types';
import { STATUS_LABEL } from '../model/types';
import { BRAND, STATUS_COLOR } from './colors';
import { CELL } from './layout';
import { FONT_FAMILY, truncate } from './truncate';

interface Props {
  item: Item;
  label: string; // positional label, e.g. "P2"
  /** Effective status; undefined for owners, which carry no status. */
  status?: Status;
  /** SVG transform that puts the bar's local frame (x along its length, y across it) in place. */
  transform: string;
  length: number;
  dimmed: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null, pointerType: string) => void;
}

/** One row or column. Drawn in a local frame so rows and (rotated) columns share the same code. */
export function ItemBar({ item, label, status, transform, length, dimmed, selected, onSelect, onHover }: Props) {
  const hasDot = status !== undefined;
  const labelX = hasDot ? 24 : 8;
  const titleX = labelX + 26;
  const shown = useMemo(() => truncate(item.title, length - titleX - 8), [item.title, length, titleX]);

  const tooltip = [
    `${label}  ${item.title}`,
    status ? `Status: ${STATUS_LABEL[status]}${item.statusOverride ? ' (manual override)' : ''}` : '',
    item.statusOverride ? `Override reason: ${item.statusOverride.reason}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <g
      transform={transform}
      opacity={dimmed ? 0.25 : 1}
      style={{ cursor: 'pointer' }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.id);
      }}
      onPointerEnter={(e) => onHover(item.id, e.pointerType)}
      onPointerLeave={(e) => onHover(null, e.pointerType)}
    >
      <title>{tooltip}</title>
      <rect
        width={length}
        height={CELL}
        fill={selected ? '#e6eefc' : '#fff'}
        stroke={selected ? BRAND : '#666'}
        strokeWidth={selected ? 2 : 1}
        vectorEffect="non-scaling-stroke"
      />
      {hasDot && (
        <>
          <circle cx={13} cy={CELL / 2} r={5} fill={STATUS_COLOR[status]} />
          {item.statusOverride && <circle cx={13} cy={CELL / 2} r={8} fill="none" stroke="#1f2d3d" strokeWidth={1.5} />}
        </>
      )}
      <g fontFamily={FONT_FAMILY} fontSize={12} style={{ userSelect: 'none' }}>
        <text x={labelX} y={CELL / 2} dominantBaseline="central" fontWeight={700} fill={BRAND}>
          {label}
        </text>
        <text x={titleX} y={CELL / 2} dominantBaseline="central" fill="#1f2d3d">
          {shown}
        </text>
      </g>
    </g>
  );
}
