// Which entry modes (Digit, Top, Center, Bottom, Grid, Color) are switched on.
// Rules: Digit is always on, and at least one pencil-mark kind must stay on.
// Hiding a mode only removes it from the mode bar and shortcuts; marks already
// placed in it stay on the board.
import { MARK_KINDS, MODES } from './game.js';

export const ALWAYS_ON = 'digit';

const isMark = (m) => MARK_KINDS.includes(m);

/** Repair any list into a valid one, in canonical order. Unknown ids are dropped. */
export function sanitizeModes(list) {
  if (!Array.isArray(list)) return [...MODES];
  const on = MODES.filter((m) => m === ALWAYS_ON || list.includes(m));
  return on.some(isMark) ? on : MODES.filter((m) => m === ALWAYS_ON || isMark(m) || on.includes(m));
}

/** Can `id` be switched off right now without breaking the rules? */
export function canDisable(modes, id) {
  if (id === ALWAYS_ON || !modes.includes(id)) return false;
  return !(isMark(id) && modes.filter(isMark).length === 1);
}

/** Flip one mode. Returns the same list if the change would break the rules. */
export function toggleMode(modes, id) {
  if (!MODES.includes(id)) return modes;
  if (modes.includes(id)) return canDisable(modes, id) ? modes.filter((m) => m !== id) : modes;
  return sanitizeModes([...modes, id]);
}

/** The mode actually in force: the chosen one, or Digit if it has since been hidden. */
export const effectiveMode = (mode, modes) => (modes.includes(mode) ? mode : ALWAYS_ON);

/** Next visible mode after `mode` (what Space does). */
export function nextMode(mode, modes) {
  const i = modes.indexOf(effectiveMode(mode, modes));
  return modes[(i + 1) % modes.length];
}
