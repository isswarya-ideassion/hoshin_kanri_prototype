import type { LinkLevel } from '../model/types';

const INK = '#1f2d3d';

/** Symbols differ by shape (filled circle / ring / triangle, or a letter), never by colour alone. */
export function LinkSymbol({ level, cx, cy }: { level: LinkLevel; cx: number; cy: number }) {
  switch (level) {
    case 'strong':
      return <circle cx={cx} cy={cy} r={6.5} fill={INK} />;
    case 'medium':
      return <circle cx={cx} cy={cy} r={5.5} fill="none" stroke={INK} strokeWidth={2} />;
    case 'weak':
      return (
        <polygon
          points={`${cx},${cy - 6.5} ${cx + 6.5},${cy + 5} ${cx - 6.5},${cy + 5}`}
          fill="none"
          stroke={INK}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    default: {
      const letter = level === 'lead' ? 'L' : level === 'support' ? 'S' : 'I';
      return (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={14}
          fontWeight={700}
          fill={INK}
          style={{ userSelect: 'none', pointerEvents: 'none' }}
        >
          {letter}
        </text>
      );
    }
  }
}
