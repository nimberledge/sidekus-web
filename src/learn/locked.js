// Pointing (box -> line) and Claiming (line -> box).
import { capitalize, cellName, unitKind, unitName } from '../lib/human/state.js';
import { b, cell, cells, eliminationPage, houseName, placedCells, position, tint, truth } from './common.js';

const POINTING = '502900100000000000409075002700480000600502004000069005100350206000000000008007503';
const CLAIMING = '200700000000000060800006150004070000530000010007800430005600090000200300400010008';

function locked(puzzle, id) {
  const P = position(puzzle, id);
  const { step } = P;
  const pointing = id === 'pointing';
  const [source, target] = step.houses;
  const [d] = step.digits;
  const [a, z] = step.cells;
  const targets = step.eliminations.map((e) => e.cell);
  const view = { mode: 'focus', digit: d };
  const both = { ...view, tints: tint([source], [target]), rings: step.cells };
  return {
    ...P,
    pages: [
      {
        title: `Where can ${d} go?`,
        text: [
          `Look at the [[${d}s]] in ${houseName(source)}. Only two cells can take one: ${cell(a)} or ${cell(z)}.`,
          `Every other empty cell there already sees a ${d}.`,
        ],
        view: { ...view, tints: tint([source]), rings: step.cells },
      },
      {
        title: `Both in one ${unitKind(target)}`,
        text: [
          `Those two cells also share ${houseName(target)}.`,
          pointing
            ? `We don't know which is the ${d}, but the box is *pointing* along that ${unitKind(target)}.`
            : `We don't know which is the ${d}, but the ${unitKind(source)} is *claiming* that box's ${d}.`,
        ],
        view: both,
      },
      {
        title: 'Try both',
        text: [`${capitalize(unitName(source))} must put its ${d} in one of them:`],
        view: both,
        choices: {
          label: `Choose where the ${d} goes`,
          options: [a, z].map((spot) => ({
            label: `If ${cellName(spot)} is ${d}`,
            view: { rings: [], truth: truth([spot], [spot === a ? z : a, ...targets]) },
            text: [`${cell(spot)} is then the ${d} for ${unitName(target)} too.`],
          })),
          after: [`${b('Either way')}, ${unitName(target)} gets its ${d} from one of these two cells.`],
        },
      },
      eliminationPage(P, {
        title: `Clear the rest of the ${unitKind(target)}`,
        text: [`So no other cell in ${unitName(target)} can be ${d}.`],
        view: { ...both, hits: placedCells(P.state, d) },
        done: `Done, without knowing which of the two cells is the ${d}. That is a ${step.name}.`,
      }),
    ],
  };
}

export const pointingLesson = () => locked(POINTING, 'pointing');
export const claimingLesson = () => locked(CLAIMING, 'claiming');
