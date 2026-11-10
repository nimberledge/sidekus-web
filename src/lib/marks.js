// Layout maths for pencil marks inside a 100x100 cell. Shared by the game board
// and the lesson boards so they always draw marks the same way.

/** "Center" marks: the digits in a line, wrapping to two lines past five. */
export function centerLayout(digits) {
  const split = Math.ceil(digits.length / 2);
  const lines = digits.length > 5 ? [digits.slice(0, split), digits.slice(split)] : [digits];
  const size = lines.length > 1 ? 24 : digits.length <= 3 ? 30 : 25;
  const ys = lines.length > 1 ? [47, 71] : [50 + size * 0.36];
  return { lines, size, ys };
}

/** "Grid" marks (NYT style): digit d always sits in the same spot of a 3x3 layout. Returns the text anchor. */
export function gridSpot(d) {
  return { x: 21 + ((d - 1) % 3) * 29, y: 31 + (((d - 1) / 3) | 0) * 28 };
}

export const GRID_MARK_SIZE = 25;
