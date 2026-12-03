// Naked Pair, Hidden Pair, Naked Triple.
import { UNITS } from '../lib/puzzle.js';
import { bit, cellName, digitList, list, numWord, unitName } from '../lib/human/state.js';
import { arrangements, b, candidates, cell, cells, either, eliminationPage, houseName, position, tint } from './common.js';

const NAKED_PAIR = '001304007000000000650702400006000003003905800200000900004807091000000000100206500';
const HIDDEN_PAIR = '000070600809020000007004009700006820900050004038700006300500700000030908001060000';
const NAKED_TRIPLE = '000300900000060047000498006800050360000106000065080001400832000980040000001009000';

const trial = (picks) => ({ trial: Object.fromEntries(picks) });
const placing = (picks) => list(picks.map(([c, d]) => `${cell(c)} = ${b(d)}`));

function nakedSubset(puzzle, id, n) {
  const P = position(puzzle, id);
  const { state, step } = P;
  const [u] = step.houses;
  const { cells: group, digits } = step;
  const ways = arrangements(group.map((c) => candidates(state, c).map((d) => [c, d])));
  const view = { mode: 'all', marks: digits, tints: tint([u]), rings: group };
  const things = numWord(n);
  return {
    ...P,
    pages: [
      {
        title: n === 2 ? 'Two matching cells' : 'Three cells, three digits',
        text: [
          `Look at these ${things} cells in ${houseName(u)}.`,
          ...group.map((c) => `${cell(c)} can only be ${either(candidates(state, c))}.`),
          n === 2
            ? `Both are limited to the same two digits, ${digitList(digits)}.`
            : `Between them there are only three digits, ${digitList(digits)}. A cell doesn't need all three.`,
        ],
        view,
      },
      {
        title: 'Try it',
        text: [`Here is every way to fill the ${things} cells without a repeat:`],
        view,
        choices: {
          label: 'Choose a way to fill the cells',
          options: ways.map((picks, i) => ({
            label: n === 2 ? `If ${cellName(picks[0][0])} is ${picks[0][1]}` : `Way ${i + 1}`,
            view: trial(picks),
            text: [`${placing(picks)}.`],
          })),
          after: [`${b('Every way')} uses up ${digitList(digits)} inside these cells.`],
        },
      },
      eliminationPage(P, {
        title: `Clear the rest of the ${unitName(u).split(' ')[0]}`,
        text: [`So no other cell in ${unitName(u)} can be ${either(digits)}.`],
        view,
        done: `That is a ${step.name}: ${things} cells holding only ${things} digits keep those digits to themselves.`,
      }),
    ],
  };
}

export const nakedPairLesson = () => nakedSubset(NAKED_PAIR, 'naked-pair', 2);
export const nakedTripleLesson = () => nakedSubset(NAKED_TRIPLE, 'naked-triple', 3);

export function hiddenPairLesson() {
  const P = position(HIDDEN_PAIR, 'hidden-pair');
  const { state, step } = P;
  const [u] = step.houses;
  const { cells: group, digits } = step;
  const [x, y] = digits;
  const base = { tints: tint([u]), rings: group };
  const all = { ...base, mode: 'all', marks: digits };
  const ways = arrangements(digits.map((d) => UNITS[u].filter((c) => state.cands[c] & bit(d)).map((c) => [c, d])));
  return {
    ...P,
    pages: [
      {
        title: `Where can ${x} go?`,
        text: [`In ${houseName(u)}, [[${x}]] fits in just two cells: ${cells(group)}.`],
        view: { ...base, mode: 'focus', digit: x },
      },
      {
        title: `And ${y}?`,
        text: [`[[${y}]] fits in just two cells of ${unitName(u)} as well, and they are ${b('the same two')}.`],
        view: { ...base, mode: 'focus', digit: y },
      },
      {
        title: 'Two digits, two homes',
        text: [
          `With every pencil mark showing, the pair is easy to miss:`,
          ...group.map((c) => `${cell(c)} shows ${digitList(candidates(state, c))}.`),
          `But ${x} and ${y} have nowhere else to go:`,
        ],
        view: all,
        choices: {
          label: 'Choose a way to place the pair',
          options: ways.map((picks) => ({
            label: `If ${cellName(picks[0][0])} is ${picks[0][1]}`,
            view: trial(picks),
            text: [`${placing(picks)}.`],
          })),
          after: [`Either way, both cells are filled by ${x} and ${y}.`],
        },
      },
      eliminationPage(P, {
        title: 'Clear everything else in them',
        text: [`There is no room in ${cells(group)} for any other digit.`],
        view: all,
        done: 'That is a Hidden Pair. With the clutter gone, the two cells show only the pair.',
      }),
    ],
  };
}
