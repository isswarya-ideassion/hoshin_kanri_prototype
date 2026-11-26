import type { Item, Matrix } from '../model/types';
import { LEVEL_LABEL } from '../model/types';
import { findLink, positionalLabel } from '../model/selectors';
import { CELL } from './layout';
import { LinkSymbol } from './LinkSymbol';

interface Props {
  matrix: Matrix;
  rows: Item[];
  cols: Item[];
  /** Top-left corner of the cell for (row i, col j). */
  cellX: (colIndex: number) => number;
  cellY: (rowIndex: number) => number;
  /** Cells whose two items are both in the thread stay bright; others dim. Null = nothing active. */
  thread: Set<string> | null;
  informational?: boolean;
  onCycle: (rowId: string, colId: string) => void;
}

/** The cells where a set of rows crosses a set of columns; clicking a cell cycles its link level. */
export function CornerGrid({ matrix, rows, cols, cellX, cellY, thread, informational, onCycle }: Props) {
  return (
    <g>
      {rows.map((row, i) =>
        cols.map((col, j) => {
          const link = findLink(matrix, row.id, col.id);
          const dimmed = thread !== null && !(thread.has(row.id) && thread.has(col.id));
          const x = cellX(j);
          const y = cellY(i);
          const pair = `${positionalLabel(matrix, row.id)} × ${positionalLabel(matrix, col.id)}`;
          return (
            <g
              key={`${row.id}|${col.id}`}
              opacity={dimmed ? 0.25 : 1}
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                onCycle(row.id, col.id);
              }}
            >
              <title>
                {`${pair}: ${link ? LEVEL_LABEL[link.level] : 'no link'}${informational ? ' (informational only — not in status)' : ''}\nClick to change`}
              </title>
              <rect
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                fill={informational ? '#f4f6f9' : '#fff'}
                stroke="#666"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
              {link && <LinkSymbol level={link.level} cx={x + CELL / 2} cy={y + CELL / 2} />}
            </g>
          );
        }),
      )}
    </g>
  );
}
