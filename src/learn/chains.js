// Skyscraper, Two-String Kite and XY-Wing: short "if not here, then there" chains.
import { CELL_UNITS, SEES, inUnit, unitKind, unitName } from '../lib/human/state.js';
import { HouseName, b, candidates, cell, either, eliminationPage, houseName, position, tint, truth } from './common.js';

const SKYSCRAPER = '000003900004029060290070038082790000100000007000061850950010084020930500001500000';
const KITE = '004300700000046009809200000001400570500000003097003100000002801900560000006001400';
const XY_WING = '000700305000001040000000268907820500040050080005034706129000000030600000708003000';

function turbot(puzzle, id) {
  const P = position(puzzle, id);
  const { step } = P;
  const kite = id === 'two-string-kite';
  const [d] = step.digits;
  const [a, p, q, e] = step.cells; // links a=p and q=e, where p sees q
  const [first, second] = step.houses;
  // The house that ties the links together: a box for the kite, a line for the skyscraper.
  const joint = CELL_UNITS[p].find((u) => inUnit(q, u) && u !== first && u !== second && (kite ? u >= 18 : u < 18));
  const view = { mode: 'focus', digit: d };
  const linked = { ...view, tints: tint([first, second]), rings: step.cells };
  return {
    ...P,
    pages: [
      {
        title: 'A strong link',
        text: [
          `${HouseName(first)} has only two spots for [[${d}]]: ${cell(a)} or ${cell(p)}.`,
          `If one of them isn't ${d}, the other must be. That is called a *strong link*.`,
        ],
        view: { ...view, tints: tint([first]), rings: [a, p] },
      },
      {
        title: 'A second one',
        text: [`${HouseName(second)} has one too: ${cell(q)} or ${cell(e)}.`],
        view: linked,
      },
      {
        title: kite ? 'Tie the strings' : 'The shared base',
        text: [
          `${cell(p)} and ${cell(q)} are both in ${houseName(joint)}, so they can't ${b('both')} be ${d}.`,
          kite
            ? `A ${unitKind(first)} link and a ${unitKind(second)} link tied together in a box: the two loose ends are the kite.`
            : `Two parallel links standing on one ${unitKind(joint)}, with their other ends out of line: the skyscraper.`,
        ],
        view: { ...view, tints: tint([first, second], [joint]), rings: [p, q] },
      },
      {
        title: 'Follow the chain',
        text: [`Now ask about one far end, ${cell(a)}:`],
        view: { ...view, tints: tint([first, second]) },
        choices: {
          label: 'Choose what to assume',
          options: [
            {
              label: `If it isn't ${d}`,
              view: { truth: truth([p, e], [a, q]) },
              text: [`Then ${cell(p)} is ${d}, so ${cell(q)} isn't, so ${cell(e)} is.`],
            },
            {
              label: `If it is ${d}`,
              view: { truth: truth([a], [p]) },
              text: [`Then one of the far ends is already ${d}.`],
            },
          ],
          after: [`Either way, ${b('at least one')} of ${cell(a)} and ${cell(e)} is ${d}.`],
        },
      },
      eliminationPage(P, {
        title: 'Look where both ends see',
        text: [`A cell that sees both ${cell(a)} and ${cell(e)} can never be ${d}.`],
        view: { ...view, rings: [a, e] },
        done: `That is a ${step.name}. Hunt for a digit with two houses that hold it only twice.`,
      }),
    ],
  };
}

export const skyscraperLesson = () => turbot(SKYSCRAPER, 'skyscraper');
export const kiteLesson = () => turbot(KITE, 'two-string-kite');

export function xyWingLesson() {
  const P = position(XY_WING, 'xy-wing');
  const { state, step } = P;
  const [pivot, one, two] = step.cells;
  const [x, y, z] = step.digits; // pivot is x/y; pincers are x/z and y/z
  const view = { mode: 'all', marks: step.digits };
  const wing = { ...view, rings: step.cells };
  const shared = (c) => unitName(CELL_UNITS[pivot].find((u) => inUnit(c, u)));
  // Sanity: the story below relies on this shape.
  if (!SEES[pivot][one] || !SEES[pivot][two]) throw new Error('unexpected XY-Wing shape');
  return {
    ...P,
    pages: [
      {
        title: 'The pivot',
        text: [`Start with a cell that has just two candidates. ${cell(pivot)} is ${either(candidates(state, pivot))}.`],
        view: { ...view, rings: [pivot] },
      },
      {
        title: 'Two pincers',
        text: [
          `${cell(one)} is ${either(candidates(state, one))} and shares ${shared(one)} with the pivot.`,
          `${cell(two)} is ${either(candidates(state, two))} and shares ${shared(two)} with it.`,
          `Each pincer takes one of the pivot's digits, and both also have a ${b(z)}.`,
        ],
        view: wing,
      },
      {
        title: 'Try both',
        text: ['The pivot has to be one of its two digits:'],
        view: wing,
        choices: {
          label: 'Choose the pivot digit',
          options: [
            [x, one],
            [y, two],
          ].map(([digit, pincer]) => ({
            label: `If the pivot is ${digit}`,
            view: { trial: { [pivot]: digit, [pincer]: z } },
            text: [`${cell(pincer)} can no longer be ${digit}, so it is ${b(z)}.`],
          })),
          after: [`${b('Either way')}, one of the pincers is ${z}. We just don't know which.`],
        },
      },
      eliminationPage(P, {
        title: 'Squeeze',
        text: [`So a cell that sees ${b('both')} pincers can't be ${z}.`],
        view: wing,
        done:
          'That is an XY-Wing. Look for a two-candidate pivot that sees two more such cells: ' +
          'each shares a different one of its digits, plus the same third digit.',
      }),
    ],
  };
}
