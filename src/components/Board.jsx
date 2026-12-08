import { memo, useMemo, useRef } from 'react';
import { maskToDigits } from '../lib/puzzle.js';
import { GRID_MARK_SIZE, centerLayout, gridSpot } from '../lib/marks.js';

// The board is one SVG: 9x9 cells of 100 units, plus a small pad so the thick
// outer border isn't clipped. Pointer maths below undoes that pad.
const S = 100;
const PAD = 4;
const VB = 9 * S + PAD * 2;
const EDGE_MARGIN = 0.12; // while dragging, ignore the outer 12% of a cell so diagonal drags don't clip corners

function MarkText({ kind, mask }) {
  const ds = maskToDigits(mask);
  if (!ds.length) return null;

  if (kind === 'grid') {
    return ds.map((d) => {
      const { x, y } = gridSpot(d);
      return (
        <text key={d} className="m grid" x={x} y={y} fontSize={GRID_MARK_SIZE}>
          {d}
        </text>
      );
    });
  }

  if (kind === 'center') {
    const { lines, size, ys } = centerLayout(ds);
    return lines.map((l, i) => (
      <text key={i} className="m center" x={50} y={ys[i]} fontSize={size}>
        {l.join('')}
      </text>
    ));
  }

  const size = ds.length <= 4 ? 26 : ds.length <= 6 ? 21 : 17;
  const y = kind === 'top' ? 4 + size * 0.85 : 94;
  return (
    <text className={`m ${kind}`} x={50} y={y} fontSize={size}>
      {ds.join('')}
    </text>
  );
}

/** One board cell. Exported for the How to play page, which draws strips of cells with it. */
export const Cell = memo(function Cell({ i, val, top, center, bottom, grid, color, given, conflict, selected, match, hint }) {
  const x = (i % 9) * S;
  const y = ((i / 9) | 0) * S;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="cell-bg" width={S} height={S} />
      {color > 0 && <rect className={`col col${color}`} width={S} height={S} />}
      {match > 0 && <rect className={match === 1 ? 'match' : 'match weak'} width={S} height={S} />}
      {hint > 0 && <rect className={`hint h${hint}`} {...(hint === 3 ? { x: 4, y: 4, width: S - 8, height: S - 8, rx: 10 } : { width: S, height: S })} />}
      {selected && <rect className="sel" width={S} height={S} />}
      {val > 0 ? (
        <text className={`d ${given ? 'given' : 'user'}${conflict ? ' bad' : ''}`} x={50} y={73} fontSize={66}>
          {val}
        </text>
      ) : (
        <>
          <MarkText kind="top" mask={top} />
          <MarkText kind="center" mask={center} />
          <MarkText kind="bottom" mask={bottom} />
          <MarkText kind="grid" mask={grid} />
        </>
      )}
    </g>
  );
});

/** Union outline of the selection: draw only the edges that border an unselected cell. */
export function selectionPath(sel) {
  if (!sel.length) return '';
  const set = new Set(sel);
  let d = '';
  for (const i of sel) {
    const r = (i / 9) | 0;
    const c = i % 9;
    const x = c * S;
    const y = r * S;
    if (r === 0 || !set.has(i - 9)) d += `M${x} ${y}h${S}`;
    if (r === 8 || !set.has(i + 9)) d += `M${x} ${y + S}h${S}`;
    if (c === 0 || !set.has(i - 1)) d += `M${x} ${y}v${S}`;
    if (c === 8 || !set.has(i + 1)) d += `M${x + S} ${y}v${S}`;
  }
  return d;
}

const GRID = (() => {
  let thin = '';
  let thick = '';
  for (let k = 0; k <= 9; k++) {
    const p = k * S;
    const seg = `M${p} 0V${9 * S}M0 ${p}H${9 * S}`;
    if (k % 3 === 0) thick += seg;
    else thin += seg;
  }
  return { thin, thick };
})();

export default function Board({ state, given, conflicts, matches, hint, sel, setSel, multi }) {
  const drag = useRef(null);
  const selSet = useMemo(() => new Set(sel), [sel]);
  const outline = useMemo(() => selectionPath(sel), [sel]);

  const toCell = (e) => {
    // The grid is drawn square and centred in the element (SVG's default preserveAspectRatio), so map
    // through that square even if CSS ever makes the element itself non-square.
    const rect = e.currentTarget.getBoundingClientRect();
    const side = Math.min(rect.width, rect.height);
    const fx = (((e.clientX - rect.left - (rect.width - side) / 2) / side) * VB - PAD) / S;
    const fy = (((e.clientY - rect.top - (rect.height - side) / 2) / side) * VB - PAD) / S;
    return [fx, fy];
  };

  const cellAt = (fx, fy, strict) => {
    const c = Math.floor(fx);
    const r = Math.floor(fy);
    if (c < 0 || c > 8 || r < 0 || r > 8) return -1;
    if (strict) {
      const ox = fx - c;
      const oy = fy - r;
      if (ox < EDGE_MARGIN || ox > 1 - EDGE_MARGIN || oy < EDGE_MARGIN || oy > 1 - EDGE_MARGIN) return -1;
    }
    return r * 9 + c;
  };

  const apply = () => {
    const d = drag.current;
    const next = new Set(d.base);
    for (const t of d.touched) {
      if (d.mode === 'remove') next.delete(t);
      else next.add(t);
    }
    setSel([...next]);
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const [fx, fy] = toCell(e);
    const c = cellAt(fx, fy, false);
    if (c < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const additive = multi || e.ctrlKey || e.metaKey || e.shiftKey;
    const base = additive ? new Set(sel) : new Set();
    drag.current = {
      base,
      mode: additive && base.has(c) ? 'remove' : 'add',
      touched: new Set([c]),
      lx: fx,
      ly: fy,
    };
    apply();
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const [fx, fy] = toCell(e);
    // Sample along the segment since the last event so fast swipes don't skip cells.
    const steps = Math.max(1, Math.ceil(Math.hypot(fx - d.lx, fy - d.ly) / 0.2));
    let changed = false;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const c = cellAt(d.lx + (fx - d.lx) * t, d.ly + (fy - d.ly) * t, true);
      if (c >= 0 && !d.touched.has(c)) {
        d.touched.add(c);
        changed = true;
      }
    }
    d.lx = fx;
    d.ly = fy;
    if (changed) apply();
  };

  const end = () => {
    drag.current = null;
  };

  return (
    <svg
      className="board"
      viewBox={`0 0 ${VB} ${VB}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      role="grid"
      aria-label="Sudoku board"
    >
      <g transform={`translate(${PAD} ${PAD})`}>
        {Array.from({ length: 81 }, (_, i) => (
          <Cell
            key={i}
            i={i}
            val={state.vals[i]}
            top={state.top[i]}
            center={state.center[i]}
            bottom={state.bottom[i]}
            grid={state.grid[i]}
            color={state.color[i]}
            given={given[i]}
            conflict={conflicts[i] === 1}
            selected={selSet.has(i)}
            match={matches[i]}
            hint={hint[i]}
          />
        ))}
        <path className="grid thin" d={GRID.thin} />
        <path className="grid thick" d={GRID.thick} />
        <path className="sel-outline" d={outline} />
      </g>
    </svg>
  );
}
