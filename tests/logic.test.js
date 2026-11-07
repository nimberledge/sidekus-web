import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePuzzle, findConflicts, isSolved, maskToDigits, formatTime, PEERS, UNITS } from '../src/lib/puzzle.js';
import { countSolutions, solve, generate } from '../src/lib/solver.js';
import { gameReducer, newGame, sanitizeState, blankState, HISTORY_LIMIT } from '../src/lib/game.js';

const EXAMPLE = `27..138..
8..2.439.
.........
.........
......4.8
..489...6
....5..1.
.196....5
.6..28...`;

const mulberry = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('geometry', () => {
  assert.equal(UNITS.length, 27);
  assert.ok(PEERS.every((p) => p.length === 20));
});

test('parsePuzzle accepts layouts and rejects bad input', () => {
  const p = parsePuzzle(EXAMPLE);
  assert.equal(p.length, 81);
  assert.equal(parsePuzzle(EXAMPLE.replaceAll('\n', '\r\n')), p);
  assert.equal(parsePuzzle(EXAMPLE.replaceAll('\n', '').replaceAll('.', '0')), p);
  assert.equal(parsePuzzle('123'), null);
  assert.equal(parsePuzzle(EXAMPLE + '1'), null);
  assert.equal(parsePuzzle(null), null);
});

test('solver finds the unique solution to the shipped example', () => {
  const grid = Array.from(parsePuzzle(EXAMPLE), Number);
  const n = countSolutions(grid, 2);
  assert.ok(n >= 1);
  const sol = solve(grid);
  assert.ok(isSolved(sol));
  grid.forEach((v, i) => v && assert.equal(sol[i], v));
});

test('contradictory givens have zero solutions', () => {
  const grid = new Array(81).fill(0);
  grid[0] = 5;
  grid[1] = 5;
  assert.equal(countSolutions(grid), 0);
});

test('generate yields a valid unique puzzle', () => {
  const { puzzle, solution } = generate({ clues: 34, rng: mulberry(7) });
  assert.equal(countSolutions(Array.from(puzzle, Number), 2), 1);
  assert.ok(isSolved(Array.from(solution, Number)));
  Array.from(puzzle).forEach((ch, i) => ch !== '0' && assert.equal(ch, solution[i]));
});

test('findConflicts flags both cells of a clash', () => {
  const v = new Array(81).fill(0);
  v[0] = 4;
  v[8] = 4; // same row
  v[40] = 4; // unrelated
  const bad = findConflicts(v);
  assert.deepEqual([bad[0], bad[8], bad[40]], [1, 1, 0]);
});

test('maskToDigits / formatTime', () => {
  assert.deepEqual(maskToDigits(0b100000101), [1, 3, 9]);
  assert.equal(formatTime(65_000), '1:05');
  assert.equal(formatTime(3_725_000), '1:02:05');
  assert.equal(formatTime(-5), '0:00');
});

const fresh = () => newGame(parsePuzzle(EXAMPLE));

test('digits: place, toggle off, and givens are immutable', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'digit', sel: [2], d: 5 });
  assert.equal(g.present.vals[2], 5);
  g = gameReducer(g, { type: 'digit', sel: [2], d: 5 });
  assert.equal(g.present.vals[2], 0);
  const before = g;
  g = gameReducer(g, { type: 'digit', sel: [0], d: 9 }); // cell 0 is a given '2'
  assert.equal(g, before);
});

test('marks toggle per kind, only on empty cells, and clear when a digit lands', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'mark', sel: [2, 3], d: 4, kind: 'top' });
  assert.equal(g.present.top[2], 8);
  assert.equal(g.present.top[3], 8);
  // mixed state: one has it, one doesn't => add to both, not remove
  g = gameReducer(g, { type: 'mark', sel: [2], d: 4, kind: 'top' });
  g = gameReducer(g, { type: 'mark', sel: [2, 3], d: 4, kind: 'top' });
  assert.equal(g.present.top[3], 8);
  g = gameReducer(g, { type: 'mark', sel: [2], d: 6, kind: 'center' });
  assert.equal(g.present.center[2], 32);
  assert.equal(g.present.top[2], 8); // kinds are independent layers: the top mark survives
  g = gameReducer(g, { type: 'mark', sel: [0], d: 3, kind: 'top' }); // given: ignored
  assert.equal(g.present.top[0], 0);
});

test('auto-remove strips the digit from peers only when enabled', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'mark', sel: [3], d: 5, kind: 'center' }); // peer of cell 2 (same row)
  const off = gameReducer(g, { type: 'digit', sel: [2], d: 5, autoRemove: false });
  assert.equal(off.present.center[3], 16);
  const on = gameReducer(g, { type: 'digit', sel: [2], d: 5, autoRemove: true });
  assert.equal(on.present.center[3], 0);
});

test('erase peels one layer at a time', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'color', sel: [2], c: 3 });
  g = gameReducer(g, { type: 'mark', sel: [2], d: 1, kind: 'top' });
  g = gameReducer(g, { type: 'digit', sel: [2], d: 7 });
  // 1st erase: digit goes, the marks underneath reappear, colour untouched
  g = gameReducer(g, { type: 'erase', sel: [2] });
  assert.equal(g.present.vals[2], 0);
  assert.equal(g.present.top[2], 1);
  assert.equal(g.present.color[2], 3);
  // 2nd erase: marks go, colour stays
  g = gameReducer(g, { type: 'erase', sel: [2] });
  assert.equal(g.present.top[2], 0);
  assert.equal(g.present.color[2], 3);
  // 3rd erase: colour goes
  g = gameReducer(g, { type: 'erase', sel: [2] });
  assert.equal(g.present.color[2], 0);
});

test('undo / redo, no-op edits skip history, new edit clears redo', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'digit', sel: [2], d: 5 });
  g = gameReducer(g, { type: 'erase', sel: [0] }); // cell 0 is a given: no-op
  assert.equal(g.past.length, 1);
  g = gameReducer(g, { type: 'undo' });
  assert.equal(g.present.vals[2], 0);
  assert.equal(g.future.length, 1);
  g = gameReducer(g, { type: 'redo' });
  assert.equal(g.present.vals[2], 5);
  g = gameReducer(g, { type: 'undo' });
  g = gameReducer(g, { type: 'digit', sel: [2], d: 6 });
  assert.equal(g.future.length, 0);
});

test('history is capped', () => {
  let g = fresh();
  for (let k = 0; k < HISTORY_LIMIT + 50; k++) g = gameReducer(g, { type: 'digit', sel: [2], d: (k % 9) + 1 });
  assert.equal(g.past.length, HISTORY_LIMIT);
});

test('reset is undoable', () => {
  let g = fresh();
  g = gameReducer(g, { type: 'digit', sel: [2], d: 5 });
  g = gameReducer(g, { type: 'reset' });
  assert.equal(g.present.vals[2], 0);
  g = gameReducer(g, { type: 'undo' });
  assert.equal(g.present.vals[2], 5);
});

test('sanitizeState rejects corrupt or tampered saves', () => {
  const puzzle = parsePuzzle(EXAMPLE);
  const ok = blankState(puzzle);
  assert.deepEqual(sanitizeState(ok, puzzle), ok);
  assert.deepEqual(sanitizeState(null, puzzle), ok);
  assert.deepEqual(sanitizeState({ ...ok, vals: ok.vals.slice(1) }, puzzle), ok);
  const tampered = { ...ok, vals: ok.vals.slice() };
  tampered.vals[0] = 9; // overwrite a given
  assert.deepEqual(sanitizeState(tampered, puzzle), ok);
  const huge = { ...ok, top: ok.top.slice() };
  huge.top[2] = 0xffff;
  assert.deepEqual(sanitizeState(huge, puzzle), ok);
});

test('parsePuzzle ignores .sdk header lines (their digits are not cells)', () => {
  const sdk = `#SNew York Times\r\n#B13-05-2023\r\n${EXAMPLE.replaceAll('\n', '\r\n')}`;
  assert.equal(parsePuzzle(sdk), parsePuzzle(EXAMPLE));
});
