import { memo } from 'react';
import { maskToDigits } from '../lib/puzzle.js';
import { bit, maskOfDigits } from '../lib/human/state.js';
import { centerLayout } from '../lib/marks.js';

// Read-only board for lessons. Same geometry as the game board (9x9 cells of
// 100 units + a small pad), but cells can show *candidates* and lesson highlights.
const S = 100;
const PAD = 4;
const VB = 9 * S + PAD * 2;
const NONE = [];

const GRID = (() => {
  let thin = '';
  let thick = '';
  for (let k = 0; k <= 9; k++) {
    const seg = `M${k * S} 0V${9 * S}M0 ${k * S}H${9 * S}`;
    if (k % 3 === 0) thick += seg;
    else thin += seg;
  }
  return { thin, thick };
})();

const Strike = ({ x1 = 24, y1 = 76, x2 = 76, y2 = 24 }) => <line className="strike" x1={x1} y1={y1} x2={x2} y2={y2} />;

// Props are primitives where possible so memo can skip untouched cells.
const Cell = memo(function Cell({ i, val, mask, mode, digit, shown, marked, crossed, removed, tints, ring, hit, struck, truth, placed, trial }) {
  const x = (i % 9) * S;
  const y = ((i / 9) | 0) * S;

  let content;
  if (val) {
    const cls = ['v', mode === 'cells' && 'plain', (hit || val === digit) && 'hit'].filter(Boolean).join(' ');
    content = (
      <text className={cls} x={50} y={72} fontSize={60}>
        {val}
      </text>
    );
  } else if (placed || trial) {
    content = (
      <g className={trial ? 'new trial' : 'new'}>
        {trial > 0 && <circle cx={50} cy={50} r={37} />}
        <text x={50} y={72} fontSize={60}>
          {trial || placed}
        </text>
      </g>
    );
  } else if (mode === 'focus') {
    const out = (crossed & bit(digit)) !== 0;
    const cls = [out && 'crossed', out && removed && 'gone', truth && `t-${truth}`].filter(Boolean).join(' ');
    content = (mask & bit(digit)) !== 0 && (
      <g className={`badge ${cls}`}>
        <circle cx={50} cy={50} r={31} />
        <text x={50} y={64} fontSize={40}>
          {digit}
        </text>
        {(out || truth === 'no') && <Strike />}
        {truth === 'yes' && <path className="check" d="M33 52l11 11 23-26" />}
      </g>
    );
  } else if (mode === 'all' || shown) {
    // Every pencil mark, drawn exactly like the game's Center marks.
    const { lines, size, ys } = centerLayout(maskToDigits(mask));
    content = lines.map((line, n) => (
      <text key={n} className="cm" x={50} y={ys[n]} fontSize={size}>
        {line.map((k) => {
          const out = (crossed & bit(k)) !== 0;
          const cls = out ? `cd crossed${removed ? ' gone' : ''}` : marked & bit(k) ? 'cd' : undefined;
          return (
            <tspan key={k} className={cls}>
              {k}
            </tspan>
          );
        })}
      </text>
    ));
  } else if (struck) {
    content = (
      <g className="ruled-out">
        <Strike x1={32} y1={68} x2={68} y2={32} />
        <Strike x1={32} y1={32} x2={68} y2={68} />
      </g>
    );
  }

  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="cell-bg" width={S} height={S} />
      {tints.map((t, n) => (
        <rect key={n} className={`tint ${t}`} width={S} height={S} />
      ))}
      {ring && <rect className="ring" x={7} y={7} width={S - 14} height={S - 14} rx={16} />}
      {content}
    </g>
  );
});

/**
 * state     {vals, cands}
 * mode      'focus' (only `digit`'s candidates, as badges), 'all' (every pencil mark)
 *           or 'cells' (placed digits, plus pencil marks in the `show` cells only)
 * digit     the digit a focus view is about (its placed copies are highlighted)
 * marks     digits picked out among the pencil marks
 * show      cells that get pencil marks in 'cells' mode
 * tints     { [cell]: ['base' | 'cover', ...] } background washes for the pattern's houses
 * rings     cells to circle
 * hits      placed cells to highlight
 * struck    empty cells to cross out in 'cells' mode
 * truth     { [cell]: 'yes' | 'no' } for the "what if the digit goes here" view
 * trial     { [cell]: digit } digits tried out, circled to show they are only assumed
 * placed    { [cell]: digit } digits just solved
 * crossed   [{cell, digit}] candidates shown struck out
 * removed   crossed candidates fade away instead of staying struck
 */
export default function MiniBoard({
  state,
  mode = 'focus',
  digit = 0,
  marks = [],
  show = [],
  tints = {},
  rings = [],
  hits = [],
  struck = [],
  truth = {},
  trial = {},
  placed = {},
  crossed = [],
  removed = false,
}) {
  const marked = maskOfDigits(marks);
  const crossMask = {};
  for (const e of crossed) crossMask[e.cell] = (crossMask[e.cell] ?? 0) | bit(e.digit);
  const label = mode === 'focus' ? `Sudoku board showing candidates for ${digit}` : 'Sudoku board';
  return (
    <svg className="mini-board" viewBox={`0 0 ${VB} ${VB}`} role="img" aria-label={label}>
      <g transform={`translate(${PAD} ${PAD})`}>
        {Array.from({ length: 81 }, (_, i) => (
          <Cell
            key={i}
            i={i}
            val={state.vals[i]}
            mask={state.cands[i]}
            mode={mode}
            digit={digit}
            shown={show.includes(i)}
            marked={marked}
            crossed={crossMask[i] ?? 0}
            removed={removed}
            tints={tints[i] ?? NONE}
            ring={rings.includes(i)}
            hit={hits.includes(i)}
            struck={struck.includes(i)}
            truth={truth[i] ?? null}
            placed={placed[i] ?? 0}
            trial={trial[i] ?? 0}
          />
        ))}
        <path className="grid thin" d={GRID.thin} />
        <path className="grid thick" d={GRID.thick} />
      </g>
    </svg>
  );
}
