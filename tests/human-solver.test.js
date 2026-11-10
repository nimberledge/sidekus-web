import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TECHNIQUES, applyStep, createState, findStep, isSolved, solveLogically, techniquesWith } from '../src/lib/human/index.js';
import { bit, cellName, numWord } from '../src/lib/human/state.js';
import { fish } from '../src/lib/human/fish.js';
import { pointing } from '../src/lib/human/intersections.js';
import { hiddenSubset, nakedSubset } from '../src/lib/human/subsets.js';
import { xyWing } from '../src/lib/human/wings.js';
import { solve } from '../src/lib/solver.js';
import { buildXWingLesson } from '../src/learn/xwing.js';

const NYT = JSON.parse(readFileSync(new URL('../src/data/nyt-daily.json', import.meta.url), 'utf8'));
const FIXTURE = JSON.parse(readFileSync(new URL('./fixtures/human-coverage.json', import.meta.url), 'utf8'));

const rc = (r, c) => r * 9 + c;
const cells = (...rcs) => rcs.map(([r, c]) => rc(r, c));

/** A blank grid where every cell still has every candidate, so we can sculpt exact patterns. */
const open = () => createState('0'.repeat(81));
const only = (state, cell, ...digits) => {
  state.cands[cell] = digits.reduce((m, d) => m | bit(d), 0);
};
const drop = (state, cell, d) => {
  state.cands[cell] &= ~bit(d);
};

/** Run a solve and check every step against the true solution. Returns the ids of the techniques used. */
function solveChecked(puzzle, techniques = TECHNIQUES) {
  const solution = solve(Array.from(puzzle, Number));
  assert.ok(solution, 'fixture puzzle must be solvable');
  const used = new Set();
  const run = solveLogically(puzzle, {
    techniques,
    onStep: (step) => {
      used.add(step.id);
      for (const { cell, digit } of step.placements) assert.equal(solution[cell], digit, `${step.id} placed ${digit} wrongly at ${cellName(cell)}`);
      for (const { cell, digit } of step.eliminations) assert.notEqual(solution[cell], digit, `${step.id} removed the real ${digit} at ${cellName(cell)}`);
    },
  });
  assert.equal(run.invalid, false);
  return { run, used };
}

test('createState derives candidates from givens and rejects contradictions', () => {
  const s = createState('1' + '0'.repeat(80));
  assert.equal(s.vals[0], 1);
  assert.equal(s.cands[0], 0);
  assert.equal(s.cands[1] & bit(1), 0, 'a peer of the 1 loses candidate 1');
  assert.ok(s.cands[80] & bit(1), 'a non-peer keeps it');
  assert.equal(createState('11' + '0'.repeat(79)), null, 'two 1s in a row');
  assert.equal(createState('123'), null, 'wrong length');
});

test('registry is sorted easiest-first with unique ids', () => {
  const ratings = TECHNIQUES.map((t) => t.rating);
  assert.deepEqual(ratings, [...ratings].sort((a, b) => a - b));
  assert.equal(new Set(TECHNIQUES.map((t) => t.id)).size, TECHNIQUES.length);
});

test('every step explains itself', () => {
  const { run } = solveChecked(FIXTURE.puzzles[0]);
  assert.ok(run.steps.length > 0);
  for (const step of run.steps) {
    assert.ok(step.summary && step.why && step.name, `${step.id} lacks text`);
    assert.ok(step.placements.length + step.eliminations.length > 0, `${step.id} does nothing`);
    assert.doesNotMatch(step.why, /\bundefined\b|NaN/, step.why);
    assert.doesNotMatch(step.why, /(^|[.?!] )(row|column|box) \d/, `sentence starts with a lowercase house name: ${step.why}`);
  }
});

test('number words read naturally in explanations', () => {
  assert.equal(numWord(3), 'three');
});

// ---- crafted patterns: each technique finds exactly what we planted ----------

test('naked pair removes the pair digits from the rest of the house', () => {
  const s = open();
  only(s, rc(0, 0), 1, 2);
  only(s, rc(0, 1), 1, 2);
  const step = nakedSubset(s, 2);
  assert.deepEqual(step.cells, cells([0, 0], [0, 1]));
  assert.ok(step.eliminations.length > 0);
  assert.ok(step.eliminations.every((e) => e.digit === 1 || e.digit === 2));
  assert.ok(step.eliminations.every((e) => !step.cells.includes(e.cell)));
});

test('hidden quad finds four digits confined to four cells', () => {
  const s = open();
  for (let c = 4; c < 9; c++) for (const d of [1, 2, 3, 4]) drop(s, rc(0, c), d);
  const step = hiddenSubset(s, 4);
  assert.equal(step.id, 'hidden-quad');
  assert.deepEqual(step.cells, cells([0, 0], [0, 1], [0, 2], [0, 3]));
  // The four host cells keep only 1-4.
  const after = applyStep(s, step);
  for (const c of step.cells) assert.equal(after.cands[c], bit(1) | bit(2) | bit(3) | bit(4));
});

test('pointing pair clears the rest of the line', () => {
  const s = open();
  for (const c of cells([1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2])) drop(s, c, 7); // box 1 keeps 7 only in its top row
  const step = pointing(s);
  assert.equal(step.id, 'pointing');
  assert.deepEqual(step.digits, [7]);
  assert.deepEqual(step.eliminations.map((e) => e.cell), cells([0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8]));
});

test('X-Wing clears the digit from the cover lines', () => {
  const s = open();
  for (const r of [0, 4]) for (let c = 0; c < 9; c++) if (c !== 1 && c !== 6) drop(s, rc(r, c), 5);
  const step = fish(s, 2);
  assert.equal(step.id, 'x-wing');
  assert.deepEqual(step.cells, cells([0, 1], [0, 6], [4, 1], [4, 6]));
  assert.equal(step.eliminations.length, 14); // 7 other rows x 2 columns
  assert.ok(step.eliminations.every((e) => e.digit === 5 && (e.cell % 9 === 1 || e.cell % 9 === 6) && ![0, 4].includes((e.cell / 9) | 0)));
});

test('XY-Wing removes the shared digit from the cell that sees both pincers', () => {
  const s = open();
  only(s, rc(0, 0), 1, 2); // pivot
  only(s, rc(0, 4), 1, 3); // pincer (row)
  only(s, rc(4, 0), 2, 3); // pincer (column)
  const step = xyWing(s);
  assert.equal(step.id, 'xy-wing');
  assert.deepEqual(step.eliminations, [{ cell: rc(4, 4), digit: 3 }]);
});

// ---- real puzzles: soundness against the true solution ----------------------

test('human solver is sound and solves NYT puzzles', () => {
  let solved = 0;
  const sample = NYT.slice(0, 120);
  for (const { puzzle } of sample) if (solveChecked(puzzle).run.solved) solved++;
  assert.equal(solved, sample.length, 'every NYT Hard in the sample falls to subsets or easier');
});

test('hard-puzzle fixture exercises every claimed technique, soundly', () => {
  const used = new Set();
  for (const puzzle of FIXTURE.puzzles) for (const id of solveChecked(puzzle).used) used.add(id);
  for (const id of FIXTURE.covers) assert.ok(used.has(id), `${id} was not used`);
});

test('restricting techniques restricts what is used', () => {
  const singles = techniquesWith(['full-house', 'last-digit', 'hidden-single-box', 'hidden-single-line', 'naked-single']);
  const { used } = solveChecked(FIXTURE.puzzles[0], singles);
  assert.ok([...used].every((id) => singles.some((t) => t.id === id)));
});

test('findStep + applyStep reproduce solveLogically', () => {
  const puzzle = NYT[0].puzzle;
  let state = createState(puzzle);
  let n = 0;
  for (let step = findStep(state); step; step = findStep(state)) {
    state = applyStep(state, step);
    n++;
  }
  assert.ok(isSolved(state));
  assert.equal(n, solveLogically(puzzle).steps.length);
});

// ---- the X-Wing lesson is derived from the solver ---------------------------

test('X-Wing lesson is built from a real X-Wing step', () => {
  const L = buildXWingLesson();
  assert.equal(L.step.id, 'x-wing');
  assert.equal(L.corners.length, 4);
  assert.equal(L.scenarios.length, 2);
  for (const sc of L.scenarios) {
    assert.equal(sc.yes.length, 2);
    assert.equal(sc.no.length, 2);
    assert.deepEqual([...sc.yes, ...sc.no].sort((a, b) => a - b), [...L.corners].sort((a, b) => a - b));
  }
  assert.ok(L.eliminated.length > 0);
  // Every eliminated candidate really is there before, and gone after.
  for (const c of L.eliminated) {
    assert.ok(L.state.cands[c] & bit(L.digit));
    assert.equal(L.after.cands[c] & bit(L.digit), 0);
  }
  // And the lesson is true: the eliminations never remove the real digit.
  const solution = solve(Array.from(L.puzzle, Number));
  for (const c of L.eliminated) assert.notEqual(solution[c], L.digit);
});
