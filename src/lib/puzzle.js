// Pure helpers for sudoku geometry, parsing and rule checking.
// A "puzzle" is an 81-char string of digits, '0' = blank.

export const CELLS = 81;

export const rowOf = (i) => (i / 9) | 0;
export const colOf = (i) => i % 9;
export const boxOf = (i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);

export const UNITS = (() => {
  const units = [];
  for (let r = 0; r < 9; r++) units.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) units.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
  for (let b = 0; b < 9; b++) {
    const r0 = ((b / 3) | 0) * 3;
    const c0 = (b % 3) * 3;
    const u = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) u.push((r0 + r) * 9 + c0 + c);
    units.push(u);
  }
  return units;
})();

export const PEERS = Array.from({ length: CELLS }, (_, i) => {
  const s = new Set();
  for (const u of UNITS) if (u.includes(i)) for (const j of u) if (j !== i) s.add(j);
  return [...s];
});

/**
 * Accepts 81 cells in any layout (one line, nine lines, with spaces/CRLF).
 * Digits 1-9 are clues; '.', '0' and '_' are blanks. Anything else is ignored.
 * Returns an 81-char string with '0' for blanks, or null if it isn't 81 cells.
 */
export function parsePuzzle(text) {
  if (typeof text !== 'string') return null;
  // .sdk files carry `#S...` / `#B13-05-2023` header lines whose digits must not count as cells.
  const body = text
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n');
  let out = '';
  for (const ch of body) {
    if (ch >= '1' && ch <= '9') out += ch;
    else if (ch === '0' || ch === '.' || ch === '_') out += '0';
  }
  return out.length === CELLS ? out : null;
}

export const toDots = (puzzle) => puzzle.replaceAll('0', '.');

/** 1 for every cell whose value repeats within its row, column or box. */
export function findConflicts(values) {
  const bad = new Uint8Array(CELLS);
  for (const unit of UNITS) {
    const first = new Array(10);
    for (const i of unit) {
      const v = values[i];
      if (!v) continue;
      if (first[v] === undefined) first[v] = i;
      else {
        bad[i] = 1;
        bad[first[v]] = 1;
      }
    }
  }
  return bad;
}

export const isFilled = (values) => values.every((v) => v > 0);

export function isSolved(values) {
  return isFilled(values) && !findConflicts(values).some(Boolean);
}

// Pencil marks are stored as 9-bit masks: bit (d-1) set <=> digit d marked.
export const maskHas = (mask, d) => (mask & (1 << (d - 1))) !== 0;
export function maskToDigits(mask) {
  const out = [];
  for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) out.push(d);
  return out;
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = (total / 3600) | 0;
  const m = ((total % 3600) / 60) | 0;
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
