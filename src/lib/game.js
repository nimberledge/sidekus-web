// Pure game state + reducer (no React). All edits go through `gameReducer`
// so undo/redo history stays consistent.
import { possibleMask } from './auto.js';
import { CELLS, PEERS } from './puzzle.js';

// Pencil-mark kinds. To add another kind: add its id here, give it a colour
// (--mark-<id> in styles.css), a label in components/Controls.jsx, and a
// renderer in components/Board.jsx.
// 'grid' is NYT style: each digit sits in a fixed spot of a 3x3 layout in the cell.
export const MARK_KINDS = ['top', 'center', 'bottom', 'grid'];
export const MODES = ['digit', ...MARK_KINDS, 'color'];
export const HISTORY_LIMIT = 300;
export const COLOR_COUNT = 9;

// 'excluded' holds the auto candidates the player has struck out (see auto.js).
const LAYERS = ['vals', ...MARK_KINDS, 'color', 'excluded'];
// Layers added after launch. Older saves don't have them, and must load as empty, not as a wiped board.
const OPTIONAL_LAYERS = new Set(['grid', 'excluded']);
const zeros = () => new Array(CELLS).fill(0);

export function blankState(puzzle) {
  const s = { vals: Array.from(puzzle, (ch) => Number(ch)) };
  for (const k of LAYERS.slice(1)) s[k] = zeros();
  return s;
}

const cloneState = (s) => Object.fromEntries(LAYERS.map((k) => [k, s[k].slice()]));

function sameState(a, b) {
  for (const k of LAYERS) for (let i = 0; i < CELLS; i++) if (a[k][i] !== b[k][i]) return false;
  return true;
}

/** Defensive restore from localStorage: wrong shape or tampered givens => blank board. */
export function sanitizeState(saved, puzzle) {
  const blank = blankState(puzzle);
  if (!saved || typeof saved !== 'object') return blank;
  const out = {};
  for (const k of LAYERS) {
    const arr = saved[k] === undefined && OPTIONAL_LAYERS.has(k) ? zeros() : saved[k];
    if (!Array.isArray(arr) || arr.length !== CELLS || !arr.every((n) => Number.isInteger(n) && n >= 0)) {
      return blank;
    }
    out[k] = arr.slice();
  }
  for (let i = 0; i < CELLS; i++) {
    if (puzzle[i] !== '0' && out.vals[i] !== Number(puzzle[i])) return blank;
    if (out.vals[i] > 9 || out.color[i] > COLOR_COUNT) return blank;
    for (const k of [...MARK_KINDS, 'excluded']) if (out[k][i] > 0x1ff) return blank;
  }
  return out;
}

export function newGame(puzzle, present = null) {
  return {
    puzzle,
    given: Array.from(puzzle, (ch) => ch !== '0'),
    present: present ?? blankState(puzzle),
    past: [],
    future: [],
  };
}

function commit(game, next) {
  if (sameState(game.present, next)) return game; // no-op edits don't pollute history
  const past = game.past.length >= HISTORY_LIMIT ? game.past.slice(1) : game.past;
  return { ...game, present: next, past: [...past, game.present], future: [] };
}

export function gameReducer(game, action) {
  const { given, present } = game;
  switch (action.type) {
    case 'load':
      return newGame(action.puzzle, action.present);

    case 'digit': {
      const targets = action.sel.filter((i) => !given[i]);
      if (!targets.length) return game;
      const { d } = action;
      const clearing = targets.every((i) => present.vals[i] === d);
      const next = cloneState(present);
      const bit = 1 << (d - 1);
      for (const i of targets) {
        next.vals[i] = clearing ? 0 : d;
        if (!clearing && action.autoRemove) {
          for (const p of PEERS[i]) for (const k of MARK_KINDS) next[k][p] &= ~bit;
        }
      }
      return commit(game, next);
    }

    case 'mark': {
      // Marks only live on empty, non-given cells. Toggle semantics match
      // Cracking the Cryptic: if every target has it, remove it; else add it everywhere.
      const targets = action.sel.filter((i) => !given[i] && present.vals[i] === 0);
      if (!targets.length) return game;
      const bit = 1 << (action.d - 1);
      const layer = action.kind;
      const allHave = targets.every((i) => present[layer][i] & bit);
      const next = cloneState(present);
      for (const i of targets) next[layer][i] = allHave ? next[layer][i] & ~bit : next[layer][i] | bit;
      return commit(game, next);
    }

    case 'candidate': {
      // The 'mark' toggle for auto candidates. A digit that row/column/box rules out can't be added.
      const bit = 1 << (action.d - 1);
      const targets = action.sel.filter((i) => !given[i] && possibleMask(present.vals, i) & bit);
      if (!targets.length) return game;
      const allShown = targets.every((i) => !(present.excluded[i] & bit));
      const next = cloneState(present);
      for (const i of targets) next.excluded[i] = allShown ? next.excluded[i] | bit : next.excluded[i] & ~bit;
      return commit(game, next);
    }

    case 'color': {
      if (!action.sel.length) return game;
      const allHave = action.sel.every((i) => present.color[i] === action.c);
      const next = cloneState(present);
      for (const i of action.sel) next.color[i] = allHave ? 0 : action.c;
      return commit(game, next);
    }

    case 'erase': {
      // One layer per press: digits first, then pencil marks, then colours.
      const editable = action.sel.filter((i) => !given[i]);
      const next = cloneState(present);
      // With auto candidates on, that kind's own marks are hidden, so Erase must not touch them.
      const kinds = MARK_KINDS.filter((k) => k !== action.autoKind);
      if (editable.some((i) => present.vals[i])) {
        for (const i of editable) next.vals[i] = 0;
      } else if (editable.some((i) => kinds.some((k) => present[k][i]))) {
        for (const i of editable) for (const k of kinds) next[k][i] = 0;
      } else {
        for (const i of action.sel) next.color[i] = 0;
      }
      return commit(game, next);
    }

    case 'reset':
      return commit(game, blankState(game.puzzle));

    case 'undo': {
      if (!game.past.length) return game;
      const past = game.past.slice(0, -1);
      return { ...game, present: game.past[game.past.length - 1], past, future: [present, ...game.future] };
    }

    case 'redo': {
      if (!game.future.length) return game;
      const [next, ...future] = game.future;
      return { ...game, present: next, past: [...game.past, present], future };
    }

    default:
      return game;
  }
}

/** True once the player has changed anything: a digit, a pencil mark or a colour. */
export function hasProgress(state, puzzle) {
  for (let i = 0; i < CELLS; i++) {
    if (state.vals[i] !== Number(puzzle[i])) return true;
    for (const k of LAYERS.slice(1)) if (state[k]?.[i]) return true;
  }
  return false;
}
