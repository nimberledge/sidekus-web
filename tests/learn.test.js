// The lessons make claims about real boards; these tests check them against the board and the true solution.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILDERS } from '../src/learn/build.js';
import { LESSONS } from '../src/learn/lessons.js';
import { arrangements } from '../src/learn/common.js';
import { TECHNIQUES, createState } from '../src/lib/human/index.js';
import { CELL_UNITS, SEES, bit, cellName, digitsOf, unitKind } from '../src/lib/human/state.js';
import { UNITS } from '../src/lib/puzzle.js';
import { countSolutions, solve } from '../src/lib/solver.js';

const BUILT = Object.fromEntries(LESSONS.map((l) => [l.slug, BUILDERS[l.slug]()]));
// Lesson slugs are technique ids, except where the id carries more detail.
const TECHNIQUE_OF = { 'hidden-single': 'hidden-single-box' };
const techniqueOf = (slug) => TECHNIQUE_OF[slug] ?? slug;
const sorted = (xs) => [...xs].sort((a, b) => a - b);

/** Every view a page can show, with its toggle, each choice and the applied action layered on. */
function viewsOf(page) {
  const views = [page.view];
  if (page.toggle) views.push({ ...page.view, ...page.toggle.view });
  for (const o of page.choices?.options ?? []) views.push({ ...page.view, ...o.view });
  if (page.apply) views.push({ ...page.view, ...page.apply.view });
  return views;
}

const textOf = (page) => [
  page.title,
  ...page.text,
  ...(page.choices?.options.flatMap((o) => [o.label, ...o.text]) ?? []),
  ...(page.choices?.after ?? []),
  ...(page.apply ? [page.apply.button, page.apply.undo, ...page.apply.done] : []),
];

test('catalogue: unique slugs, complete entries, one builder each, X-Wing included', () => {
  const slugs = LESSONS.map((l) => l.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(slugs.includes('x-wing'));
  assert.deepEqual([...slugs].sort(), Object.keys(BUILDERS).sort());
  for (const l of LESSONS) {
    assert.match(l.slug, /^[a-z-]+$/);
    assert.ok(l.title && l.blurb && ['Beginner', 'Intermediate', 'Advanced'].includes(l.level), l.slug);
  }
});

test('catalogue is ordered easiest first, matching the solver', () => {
  const rank = LESSONS.map((l) => TECHNIQUES.findIndex((t) => t.id === techniqueOf(l.slug)));
  assert.ok(rank.every((r) => r >= 0));
  assert.deepEqual(rank, sorted(rank));
  const levels = LESSONS.map((l) => ['Beginner', 'Intermediate', 'Advanced'].indexOf(l.level));
  assert.deepEqual(levels, sorted(levels));
});

test('the catalogue module stays free of imports', () => {
  assert.doesNotMatch(readFileSync(new URL('../src/learn/lessons.js', import.meta.url), 'utf8'), /^\s*import\b/m);
});

for (const { slug } of LESSONS) {
  const L = BUILT[slug];
  const solution = solve(Array.from(L.puzzle, Number));

  test(`${slug}: a real, sound step from a uniquely solvable puzzle`, () => {
    assert.equal(L.step.id, techniqueOf(slug));
    assert.equal(countSolutions(Array.from(L.puzzle, Number), 2), 1);
    for (const { cell, digit } of L.step.placements) assert.equal(solution[cell], digit);
    for (const { cell, digit } of L.step.eliminations) {
      assert.notEqual(solution[cell], digit);
      assert.ok(L.state.cands[cell] & bit(digit));
    }
  });

  // Learners can only check what is on the board, so no example may lean on an earlier, invisible elimination.
  test(`${slug}: every candidate follows from the placed digits alone`, () => {
    const plain = createState(L.state.vals).cands;
    // X-Wing's position has had other digits trimmed already, but the lesson only argues about its own digit.
    const mask = slug === 'x-wing' ? bit(L.step.digits[0]) : 0x1ff;
    assert.deepEqual(L.state.cands.map((m) => m & mask), plain.map((m) => m & mask));
  });

  test(`${slug}: pages are well formed and only show things that are on the board`, () => {
    assert.ok(L.pages.length >= 3);
    for (const page of L.pages) {
      for (const text of textOf(page)) {
        assert.doesNotMatch(text, /undefined|NaN|\[object/, text);
        assert.doesNotMatch(text, /^(\*\*)?(row|column|box) /, `lowercase sentence start: ${text}`);
        assert.equal((text.match(/\*\*/g) ?? []).length % 2, 0, text);
      }
      for (const view of viewsOf(page)) {
        for (const c of [...(view.rings ?? []), ...(view.show ?? [])]) assert.ok(c >= 0 && c < 81);
        for (const c of view.hits ?? []) assert.ok(L.state.vals[c], `${cellName(c)} is highlighted but empty`);
        for (const c of view.struck ?? []) assert.equal(L.state.vals[c], 0);
        for (const { cell, digit } of view.crossed ?? []) assert.ok(L.state.cands[cell] & bit(digit));
        for (const c of Object.keys(view.truth ?? {})) assert.ok(L.state.cands[c] & bit(view.digit), `${cellName(+c)} cannot be ${view.digit}`);
        for (const [c, d] of [...Object.entries(view.trial ?? {}), ...Object.entries(view.placed ?? {})]) {
          assert.ok(L.state.cands[c] & bit(d), `${d} is not a candidate of ${cellName(+c)}`);
        }
        // Digits assumed together never clash.
        const assumed = [
          ...Object.entries(view.trial ?? {}).map(([c, d]) => [+c, d]),
          ...Object.entries(view.truth ?? {}).filter(([, v]) => v === 'yes').map(([c]) => [+c, view.digit]),
        ];
        for (const [a, d] of assumed) for (const [b, e] of assumed) assert.ok(!(d === e && SEES[a][b]));
      }
    }
  });
}

// ---- the specific claims each story makes ------------------------------------

test('full house: the unit really has one gap', () => {
  const { state, step } = BUILT['full-house'];
  assert.equal(UNITS[step.houses[0]].filter((c) => !state.vals[c]).length, 1);
});

for (const slug of ['hidden-single', 'hidden-single-line']) {
  test(`${slug}: placed digits rule out every other cell, and the target alone looks open`, () => {
    const { state, step } = BUILT[slug];
    const [{ cell: target, digit }] = step.placements;
    for (const c of UNITS[step.houses[0]]) {
      if (c === target || state.vals[c]) continue;
      const by = step.evidence.find((e) => e.cell === c).by;
      assert.ok(SEES[c][by] && state.vals[by] === digit);
    }
    assert.ok(digitsOf(state.cands[target]).length > 1);
  });
}

test('naked single: its row, column and box leave exactly one digit', () => {
  const { state, step } = BUILT['naked-single'];
  const [{ cell, digit }] = step.placements;
  const taken = new Set(CELL_UNITS[cell].flatMap((u) => UNITS[u].map((c) => state.vals[c])).filter(Boolean));
  assert.equal(taken.size, 8);
  assert.ok(!taken.has(digit));
});

for (const slug of ['pointing', 'claiming']) {
  test(`${slug}: two spots, both in the target, which every struck cell shares`, () => {
    const { state, step } = BUILT[slug];
    const [source, target] = step.houses;
    const [d] = step.digits;
    assert.deepEqual(UNITS[source].filter((c) => state.cands[c] & bit(d)), step.cells);
    assert.equal(step.cells.length, 2);
    assert.equal(unitKind(source) === 'box', slug === 'pointing');
    for (const c of [...step.cells, ...step.eliminations.map((e) => e.cell)]) assert.ok(UNITS[target].includes(c));
  });
}

for (const slug of ['naked-pair', 'naked-triple']) {
  test(`${slug}: the cells hold only those digits, and every way uses them all`, () => {
    const { state, step, pages } = BUILT[slug];
    assert.deepEqual(sorted(new Set(step.cells.flatMap((c) => digitsOf(state.cands[c])))), step.digits);
    const options = pages.find((p) => p.choices).choices.options;
    assert.ok(options.length >= 2);
    for (const o of options) assert.deepEqual(sorted(Object.values(o.view.trial)), step.digits);
    for (const e of step.eliminations) assert.ok(UNITS[step.houses[0]].includes(e.cell) && !step.cells.includes(e.cell));
  });
}

test('hidden pair: each digit fits only in the two cells', () => {
  const { state, step } = BUILT['hidden-pair'];
  for (const d of step.digits) assert.deepEqual(UNITS[step.houses[0]].filter((c) => state.cands[c] & bit(d)), step.cells);
});

test('swordfish: every way to fill the base rows uses all three cover columns', () => {
  const { state, step } = BUILT.swordfish;
  const [d] = step.digits;
  const base = step.houses.slice(0, 3);
  const cover = step.houses.slice(3);
  assert.ok(base.every((u) => unitKind(u) === 'row') && cover.every((u) => unitKind(u) === 'column'));
  const ways = arrangements(base.map((u) => UNITS[u].filter((c) => state.cands[c] & bit(d)).map((c) => [c, d])));
  assert.ok(ways.length >= 2);
  for (const way of ways) for (const u of cover) assert.equal(way.filter(([c]) => UNITS[u].includes(c)).length, 1);
});

for (const slug of ['skyscraper', 'two-string-kite']) {
  test(`${slug}: two strong links, joined, with eliminations seeing both far ends`, () => {
    const { state, step } = BUILT[slug];
    const [d] = step.digits;
    const [a, b, c, e] = step.cells;
    const spots = (u) => UNITS[u].filter((x) => state.cands[x] & bit(d));
    assert.deepEqual(sorted(spots(step.houses[0])), sorted([a, b]));
    assert.deepEqual(sorted(spots(step.houses[1])), sorted([c, e]));
    assert.ok(SEES[b][c]);
    for (const { cell } of step.eliminations) assert.ok(SEES[cell][a] && SEES[cell][e]);
    const kinds = step.houses.map(unitKind).sort();
    assert.deepEqual(kinds, slug === 'skyscraper' ? [kinds[0], kinds[0]] : ['column', 'row']);
  });
}

test('xy-wing: pivot and pincers have the shape the lesson describes', () => {
  const { state, step } = BUILT['xy-wing'];
  const [pivot, one, two] = step.cells;
  const [x, y, z] = step.digits;
  assert.deepEqual(digitsOf(state.cands[pivot]), sorted([x, y]));
  assert.deepEqual(digitsOf(state.cands[one]), sorted([x, z]));
  assert.deepEqual(digitsOf(state.cands[two]), sorted([y, z]));
  assert.ok(SEES[pivot][one] && SEES[pivot][two]);
  for (const { cell, digit } of step.eliminations) assert.ok(digit === z && SEES[cell][one] && SEES[cell][two]);
});

test('every lesson ends on a page with a button, which is what marks it done', () => {
  for (const { slug } of LESSONS) assert.ok(BUILT[slug].pages.at(-1).apply, slug);
});
