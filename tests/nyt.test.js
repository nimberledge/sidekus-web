import test from 'node:test';
import assert from 'node:assert/strict';
import { extractGameData, toEntry } from '../scripts/nyt-parse.mjs';
import { parsePuzzle } from '../src/lib/puzzle.js';
import { solve } from '../src/lib/solver.js';

const PUZZLE = parsePuzzle(`27..138..
8..2.439.
.........
.........
......4.8
..489...6
....5..1.
.196....5
.6..28...`);
const cells = Array.from(PUZZLE, Number);
const solution = solve(cells);

const hard = (over = {}) => ({
  print_date: '2026-11-06',
  puzzle_data: { puzzle: cells, solution },
  ...over,
});

test('extractGameData reads the embedded JSON', () => {
  const html = `<html><script type="text/javascript">window.gameData = ${JSON.stringify({ hard: hard() })}</script></html>`;
  assert.equal(extractGameData(html).hard.print_date, '2026-11-06');
});

test('extractGameData fails loudly when the layout changes', () => {
  assert.throws(() => extractGameData('<html>nothing here</html>'), /not found/);
});

test('toEntry builds an id/name/puzzle matching the existing archive format', () => {
  assert.deepEqual(toEntry(hard()), { id: 'nyt-hard-2026-11-06', name: 'Nov 6, 2026', puzzle: PUZZLE });
});

test('toEntry rejects a solution that disagrees with ours', () => {
  const wrong = solution.slice();
  wrong[2] = wrong[2] === 1 ? 2 : 1;
  assert.throws(() => toEntry(hard({ puzzle_data: { puzzle: cells, solution: wrong } })), /match/);
});

test('toEntry rejects malformed input', () => {
  assert.throws(() => toEntry(hard({ print_date: 'yesterday' })), /print_date/);
  assert.throws(() => toEntry(hard({ puzzle_data: { puzzle: cells.slice(1), solution } })), /81 cells/);
  assert.throws(() => toEntry(hard({ puzzle_data: { puzzle: new Array(81).fill(0), solution } })), /multiple/);
});
