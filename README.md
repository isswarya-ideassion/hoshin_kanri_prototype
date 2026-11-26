# Hoshin Kanri X-Matrix prototype

Clickable, frontend-only prototype (React + TypeScript + Vite) for validating the X-matrix concept.
No backend or login. Data autosaves to `localStorage`; use **Export JSON / Import JSON** to share it
and **Reset to sample data** to start over.

```
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run build    # type-check + production build
```

## How it is organised

One typed `Matrix` object (`{ items, links }`) lives in a `useReducer` in `src/App.tsx`. The SVG is a
pure rendering of it; every action goes through the reducer and re-renders. Links reference item ids,
never positions, and labels such as `P2` are derived from each section's sort order.

| Folder | What lives there |
|---|---|
| `src/model/` | Pure TypeScript, no React: types, reducer, status calculation and roll-up, thread, health checks, sample data, storage. Unit-tested. |
| `src/matrix/` | The SVG: geometry (`layout.ts`), item bars, corner grids, pan/zoom, text truncation, legend. |
| `src/panel/` | Side panel: item form, metric editor and trend chart, status override, delete confirm, health checks. |
| `src/components/` | Toolbar (export, import, reset). |

Business rules to know about:

- **Metric status**: expected value is a straight line from baseline (at the start date) to target (at
  the end date), evaluated on the date of the latest value. Performance is
  `(actual − baseline) / (expected − baseline)`: ≥ 0.90 on track, ≥ 0.70 at risk, otherwise off track.
- **Roll-up** (priorities ← metrics, annual ← priorities, goals ← annual): `no_data` children are
  dropped, then only the strongest link level still present counts, and the worst status wins. A
  manual override on a child is used instead of its calculated status. Goal–metric links and owners
  never affect status.
- **Thread highlight**: the selected item plus its ancestors and descendants along
  goals → annual → priorities → metrics / owners. Siblings are not included.

## Known limits (prototype)

- Pinch-to-zoom is implemented with pointer events but has only been exercised with mouse and
  emulated touch, not on a physical tablet.
- On narrow screens the side panel is a drawer that covers part of the matrix.
- The production bundle is about 570 kB, mostly Recharts. It is not code-split.
