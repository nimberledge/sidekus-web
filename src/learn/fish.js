// X-Wing and Swordfish: one digit, N base lines confined to N cover lines.
import { UNITS } from '../lib/puzzle.js';
import { cellName, list, numWord, unitKind, unitName } from '../lib/human/state.js';
import { HouseName, arrangements, b, cell, cells, eliminationPage, position, tint, truth, unlockedBy } from './common.js';
import { buildXWingLesson } from './xwing.js';

const SWORDFISH = '004106053900000100000908006060000200580000064009000030600501000001000009490302600';

export function xWingLesson() {
  const L = buildXWingLesson();
  const { digit: d, base, cover, corners, scenarios, eliminated, step } = L;
  const [b1, b2] = base;
  const [c1, c2] = cover;
  const baseKind = `${unitKind(b1)}s`;
  const coverKind = `${unitKind(c1)}s`;
  const rowOne = corners.filter((c) => UNITS[b1].includes(c));
  const view = { mode: 'focus', digit: d };
  const boxed = { ...view, tints: tint(base, cover) };
  const next = unlockedBy(step, L.after);
  return {
    puzzle: L.puzzle,
    state: L.state,
    step,
    after: L.after,
    pages: [
      {
        title: 'Pick one digit',
        text: [
          `X-Wing watches a single digit at a time. Here is every cell where a [[${d}]] could still go. ` +
            `The [[${d}s]] already placed are what rule the others out.`,
        ],
        view,
        toggle: { label: 'Show every pencil mark', view: { mode: 'all', marks: [d] } },
      },
      {
        title: 'A line with only two spots',
        text: [
          `In ${b(unitName(b1))}, the ${d} has just two places left: ${cell(rowOne[0])} or ${cell(rowOne[1])}. It has to be in one of them.`,
        ],
        view: { ...view, tints: tint([b1]), rings: rowOne },
      },
      {
        title: '…and its twin',
        text: [
          `${HouseName(b2)} is in the same boat, and its two spots line up in the very same ${coverKind}: ` +
            `${b(unitName(c1))} and ${b(unitName(c2))}.`,
        ],
        view: { ...view, tints: tint(base), rings: corners },
      },
      {
        title: 'Four corners',
        text: [
          `Those four cells make a rectangle: that's the X-Wing. Both ${baseKind} need a ${d}, ` +
            'and the only way to fit them is on opposite corners.',
        ],
        view: { ...boxed, rings: corners },
      },
      {
        title: 'Two ways it can go',
        text: [`There are only two ways to place both ${d}s. Try each one:`],
        view: boxed,
        choices: {
          label: 'Choose a corner to assume',
          options: scenarios.map((s) => ({
            label: `If ${cellName(s.corner)} is ${d}`,
            view: { truth: truth(s.yes, s.no) },
            text: [`Then ${cell(s.yes[1])} is ${d} too, and the other two corners can't be.`],
          })),
          after: [
            `Flip the switch: the ${d}s just swap diagonals, but ${b(unitName(c1))} and ${b(unitName(c2))} ` +
              `get their ${d} from the rectangle *either way*.`,
          ],
        },
      },
      {
        title: `Nothing else can be ${d}`,
        text: [step.why],
        view: { ...boxed, rings: corners, crossed: step.eliminations },
        apply: {
          button: 'Remove them',
          undo: 'Put them back',
          view: { removed: true },
          done: [
            `Gone: ${eliminated.length} pencil marks, without guessing anything.`,
            ...(next ? [`That opens up the solver's next move, a simpler one: ${b(next.name)}.`] : []),
          ],
        },
      },
    ],
  };
}

export function swordfishLesson() {
  const P = position(SWORDFISH, 'swordfish');
  const { state, step } = P;
  const [d] = step.digits;
  const base = step.houses.slice(0, 3);
  const cover = step.houses.slice(3);
  const baseKind = `${unitKind(base[0])}s`;
  const coverKind = `${unitKind(cover[0])}s`;
  const spots = base.map((u) => step.cells.filter((c) => UNITS[u].includes(c)));
  const ways = arrangements(spots.map((line) => line.map((c) => [c, d])));
  const view = { mode: 'focus', digit: d };
  const fished = { ...view, tints: tint(base, cover), rings: step.cells };
  return {
    ...P,
    pages: [
      {
        title: `One digit, three ${baseKind}`,
        text: [
          `A Swordfish is a bigger X-Wing. Follow [[${d}]] through three ${baseKind}:`,
          ...base.map((u, i) => `${HouseName(u)}: only ${cells(spots[i])}.`),
          ...(spots.some((s) => s.length < 3) ? [`A ${unitKind(base[0])} doesn't need all three spots.`] : []),
        ],
        view: { ...view, tints: tint(base), rings: step.cells },
      },
      {
        title: `Only three ${coverKind}`,
        text: [`All those spots fall inside ${b(list(cover.map(unitName)))}.`],
        view: fished,
      },
      {
        title: 'Every way it can go',
        text: [
          `Each of the three ${baseKind} needs one ${d}, and no two can share a ${unitKind(cover[0])} or box. ` +
            `${ways.length === 2 ? 'Here are both ways' : `Here are all ${numWord(ways.length)} ways`}:`,
        ],
        view: { ...view, tints: tint(base, cover) },
        choices: {
          label: `Choose a way to place the ${d}s`,
          options: ways.map((picks, i) => ({
            label: `Way ${i + 1}`,
            view: { truth: truth(picks.map(([c]) => c), step.cells.filter((c) => !picks.some(([p]) => p === c))) },
            text: [`${d} goes in ${cells(picks.map(([c]) => c))}.`],
          })),
          after: [`${b('Every way')} puts a ${d} in each of those three ${coverKind}.`],
        },
      },
      eliminationPage(P, {
        title: `Nothing else can be ${d}`,
        text: [
          `The three ${coverKind} get their ${d}s from these ${baseKind}, so every other ${d} in those ${coverKind} goes.`,
        ],
        view: fished,
        done: `That is a Swordfish: ${step.eliminations.length} pencil marks gone without guessing.`,
      }),
    ],
  };
}
