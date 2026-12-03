// Lessons that place a digit: Full House, Hidden Single (box and line), Naked Single.
import { UNITS } from '../lib/puzzle.js';
import { CELL_UNITS, capitalize, digitList, inUnit, list, unitKind, unitName } from '../lib/human/state.js';
import { HouseName, b, candidates, cell, cells, either, filledIn, houseName, placedCells, placementPage, position, tint } from './common.js';

const FULL_HOUSE = '004068007020710000008900000000300052000007410800000900030004200050200000000000000';
const HIDDEN_BOX = '079500362000900800080607091000000040703000209090000000230809050001004000945001680';
const HIDDEN_LINE = '020705001000402600900000030005800000360000079000001300080000003001308000700509080';
const NAKED = '006005009800000760001900020000802050400000001050301000020007900074000008600400300';

export function fullHouse() {
  const P = position(FULL_HOUSE, 'full-house');
  const { state, step } = P;
  const [u] = step.houses;
  const [{ cell: target, digit }] = step.placements;
  const filled = filledIn(state, u);
  const have = filled.map((c) => state.vals[c]).sort((x, y) => x - y);
  const view = { mode: 'cells', tints: tint([u]) };
  return {
    ...P,
    pages: [
      {
        title: 'One gap left',
        text: [
          'Every row, column and box holds the digits 1 to 9 exactly once.',
          `Look at ${houseName(u)}: eight cells are filled and only ${cell(target)} is empty.`,
        ],
        view: { ...view, rings: [target] },
      },
      {
        title: 'Which digit is missing?',
        text: [`${capitalize(unitName(u))} already has ${digitList(have)}. The only digit it lacks is ${b(digit)}.`],
        view: { ...view, rings: [target], hits: filled },
      },
      placementPage(P, {
        title: 'Fill it in',
        text: [`So ${cell(target)} is ${b(digit)}. No pencil marks needed.`],
        view: { ...view, rings: [target], hits: filled },
        done: 'That is a Full House. Whenever a row, column or box is down to one gap, fill it straight away.',
      }),
    ],
  };
}

/**
 * Group the ruled-out cells by which placed digit sees them. Each group lists
 * the house(s) it acts along: one if a single house covers all its cells.
 */
function ruledOut(step) {
  const byBlocker = new Map();
  for (const { cell: c, by } of step.evidence) byBlocker.set(by, [...(byBlocker.get(by) ?? []), c]);
  return [...byBlocker].map(([by, out]) => {
    const common = CELL_UNITS[by].find((u) => out.every((c) => inUnit(c, u)));
    const vias = common !== undefined ? [common] : [...new Set(out.map((c) => CELL_UNITS[by].find((u) => inUnit(c, u))))];
    return { by, out, vias };
  });
}

function hiddenSingle(puzzle, id) {
  const P = position(puzzle, id);
  const { state, step } = P;
  const [u] = step.houses;
  const [{ cell: target, digit: d }] = step.placements;
  const kind = unitKind(u);
  const empty = UNITS[u].filter((c) => !state.vals[c]);
  const groups = ruledOut(step);
  const blockers = [...new Set(groups.map((g) => g.by))];
  const others = candidates(state, target);
  const view = { mode: 'cells', hits: placedCells(state, d), tints: tint([u]) };
  const struck = step.evidence.map((e) => e.cell);
  return {
    ...P,
    pages: [
      {
        title: `Pick a digit and a ${kind}`,
        text: [
          `${HouseName(u)} still needs a [[${d}]]. It has ${empty.length} empty cells: which one gets it?`,
          `The [[${d}s]] already on the board are highlighted.`,
        ],
        view,
      },
      {
        title: 'Rule cells out',
        text: [
          `A cell can't be ${d} if it shares a row, column or box with another ${d}.`,
          ...groups.map(({ by, out, vias }) => `The ${d} at ${cell(by)} rules out ${cells(out)} (${list(vias.map(unitName))}).`),
        ],
        view: { ...view, tints: tint([u], [...new Set(groups.flatMap((g) => g.vias))]), rings: blockers, struck },
      },
      placementPage(P, {
        title: 'Only one place left',
        text: [
          `${cell(target)} is the only cell in ${unitName(u)} that can take the ${d}.`,
          `It is *hidden* because the cell on its own could be ${either(others)}. ` +
            `You only see the answer by asking where the ${d} can go.`,
        ],
        view: { ...view, rings: [target], struck, show: [target], marks: [d] },
        done: `That is a Hidden Single. Work through the digits one at a time and check each ${kind} that is missing it.`,
      }),
    ],
  };
}

export const hiddenSingleBoxLesson = () => hiddenSingle(HIDDEN_BOX, 'hidden-single-box');
export const hiddenSingleLineLesson = () => hiddenSingle(HIDDEN_LINE, 'hidden-single-line');

export function nakedSingle() {
  const P = position(NAKED, 'naked-single');
  const { state, step } = P;
  const [{ cell: target, digit }] = step.placements;
  const units = CELL_UNITS[target]; // row, column, box

  const seen = new Set();
  let hits = [];
  const scans = units.map((u, i) => {
    const fresh = filledIn(state, u).filter((c) => !seen.has(state.vals[c]));
    const digits = fresh.map((c) => state.vals[c]).sort((x, y) => x - y);
    digits.forEach((d) => seen.add(d));
    hits = [...hits, ...fresh];
    return {
      title: ['Check its row', '…then its column', '…and its box'][i],
      text: [
        `${capitalize(unitName(u))} ${i ? 'adds' : 'already has'} ${digitList(digits)}, so ${cell(target)} can't be ` +
          `${digits.length > 1 ? 'any of those' : 'that'}.`,
        `Ruled out so far: ${b([...seen].sort((x, y) => x - y).join(' '))}`,
      ],
      view: { mode: 'cells', tints: tint([u]), rings: [target], hits },
    };
  });

  return {
    ...P,
    pages: [
      {
        title: 'Look at one cell',
        text: [`This time start with a cell, ${cell(target)}, and ask: what can go here?`],
        view: { mode: 'cells', rings: [target], tints: tint(units) },
      },
      ...scans,
      placementPage(P, {
        title: 'One digit left',
        text: [`Eight digits are taken by cells that ${cell(target)} can see. Only ${b(digit)} remains.`],
        view: { mode: 'cells', rings: [target], hits, tints: tint(units), show: [target], marks: [digit] },
        done:
          'That is a Naked Single. A hidden single asks "where can this digit go?"; a naked single asks "what can go in this cell?"',
      }),
    ],
  };
}
