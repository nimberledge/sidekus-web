import test from 'node:test';
import assert from 'node:assert/strict';
import { autoMarkKind, candidateMasks, possibleMask } from '../src/lib/auto.js';
import { gameReducer, hasProgress, newGame, sanitizeState } from '../src/lib/game.js';
import { maskToDigits } from '../src/lib/puzzle.js';

// Cell 0 is empty; 1 sits in its row, 2 in its column, 3 in its box.
const cells = new Array(81).fill('0');
cells[5] = '1';
cells[45] = '2';
cells[10] = '3';
const PUZZLE = cells.join('');
const run = (game, ...actions) => actions.reduce(gameReducer, game);

test('mark kind: preference, then grid, then the only or first enabled', () => {
  assert.equal(autoMarkKind(['digit', 'top'], null), 'top');
  assert.equal(autoMarkKind(['digit', 'top', 'grid'], null), 'grid');
  assert.equal(autoMarkKind(['digit', 'center', 'grid'], 'center'), 'center');
  assert.equal(autoMarkKind(['digit', 'center', 'bottom'], 'grid'), 'center');
});

test('candidates come from row, column and box only', () => {
  const { vals, excluded } = newGame(PUZZLE).present;
  assert.deepEqual(maskToDigits(possibleMask(vals, 0)), [4, 5, 6, 7, 8, 9]);
  assert.equal(candidateMasks(vals, excluded)[5], 0);
});

test('striking a candidate toggles, undoes and counts as progress', () => {
  const strike = { type: 'candidate', sel: [0], d: 4 };
  const g = run(newGame(PUZZLE), strike);
  assert.deepEqual(maskToDigits(candidateMasks(g.present.vals, g.present.excluded)[0]), [5, 6, 7, 8, 9]);
  assert.ok(hasProgress(g.present, PUZZLE));
  assert.equal(run(g, strike).present.excluded[0], 0);
  assert.equal(run(g, { type: 'undo' }).present.excluded[0], 0);
  const fresh = newGame(PUZZLE);
  assert.equal(run(fresh, { type: 'candidate', sel: [0], d: 1 }), fresh);
});

test('erase leaves the hidden marks of the auto kind alone', () => {
  const g = run(
    newGame(PUZZLE),
    { type: 'mark', sel: [0], d: 4, kind: 'grid' },
    { type: 'mark', sel: [0], d: 5, kind: 'top' },
    { type: 'erase', sel: [0], autoKind: 'grid' },
  );
  assert.equal(g.present.top[0], 0);
  assert.notEqual(g.present.grid[0], 0);
});

test('saves from before auto candidates still load', () => {
  const old = { ...newGame(PUZZLE).present };
  delete old.excluded;
  old.top = old.top.slice();
  old.top[0] = 8;
  const restored = sanitizeState(old, PUZZLE);
  assert.equal(restored.top[0], 8);
  assert.equal(restored.excluded[0], 0);
});
