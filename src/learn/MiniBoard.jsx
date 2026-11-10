import { memo } from 'react';
import { maskToDigits } from '../lib/puzzle.js';
import { centerLayout } from '../lib/marks.js';

// Read-only board for lessons. Same geometry as the game board (9x9 cells of
// 100 units + a small pad), but cells show *candidates* and lesson highlights.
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

const Cell = memo(function Cell({ i, val, mask, digit, mode, tints, ring, truth, crossed, gone }) {
  const x = (i % 9) * S;
  const y = ((i / 9) | 0) * S;
  const has = (mask & (1 << (digit - 1))) !== 0;
  const cls = [crossed && 'crossed', gone && 'gone', truth && `t-${truth}`].filter(Boolean).join(' ');

  let content;
  if (val) {
    content = (
      <text className={`v${val === digit ? ' hit' : ''}`} x={50} y={72} fontSize={60}>
        {val}
      </text>
    );
  } else if (mode === 'focus') {
    content = has && (
      <g className={`badge ${cls}`}>
        <circle cx={50} cy={50} r={31} />
        <text x={50} y={64} fontSize={40}>
          {digit}
        </text>
        {(crossed || truth === 'no') && <Strike />}
        {truth === 'yes' && <path className="check" d="M33 52l11 11 23-26" />}
      </g>
    );
  } else {
    // Every pencil mark, drawn exactly like the game's Center marks.
    const { lines, size, ys } = centerLayout(maskToDigits(mask));
    content = lines.map((line, n) => (
      <text key={n} className="cm" x={50} y={ys[n]} fontSize={size}>
        {line.map((k) => (
          <tspan key={k} className={k === digit ? `cd${crossed ? ' crossed' : ''}${gone ? ' gone' : ''}` : undefined}>
            {k}
          </tspan>
        ))}
      </text>
    ));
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
 * digit     the digit the lesson is about
 * mode      'focus' (only that digit's candidates, as badges) or 'all' (every pencil mark)
 * tints     { [cell]: ['base' | 'cover', ...] } background washes for the pattern's lines
 * rings     cells to circle
 * truth     { [cell]: 'yes' | 'no' } for the "what if this corner is the digit" view
 * crossed   cells whose `digit` candidate is shown struck out
 * removed   crossed candidates fade away instead of staying struck
 */
export default function MiniBoard({ state, digit, mode = 'focus', tints = {}, rings = [], truth = {}, crossed = [], removed = false }) {
  const ringSet = new Set(rings);
  const crossSet = new Set(crossed);
  return (
    <svg className="mini-board" viewBox={`0 0 ${VB} ${VB}`} role="img" aria-label={`Sudoku board showing candidates for ${digit}`}>
      <g transform={`translate(${PAD} ${PAD})`}>
        {Array.from({ length: 81 }, (_, i) => (
          <Cell
            key={i}
            i={i}
            val={state.vals[i]}
            mask={state.cands[i]}
            digit={digit}
            mode={mode}
            tints={tints[i] ?? NONE}
            ring={ringSet.has(i)}
            truth={truth[i] ?? null}
            crossed={crossSet.has(i)}
            gone={removed && crossSet.has(i)}
          />
        ))}
        <path className="grid thin" d={GRID.thin} />
        <path className="grid thick" d={GRID.thick} />
      </g>
    </svg>
  );
}
