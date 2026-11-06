// Pure parsing/validation for the NYT sudoku page (no network, so it's testable).
import { parsePuzzle } from '../src/lib/puzzle.js';
import { countSolutions, solve } from '../src/lib/solver.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Pulls the `window.gameData = {...}` JSON blob out of the page HTML. */
export function extractGameData(html) {
  const key = 'window.gameData = ';
  const start = html.indexOf(key);
  if (start < 0) throw new Error('window.gameData not found - the NYT page layout may have changed');
  const end = html.indexOf('</script>', start);
  if (end < 0) throw new Error('window.gameData script tag is not closed');
  return JSON.parse(html.slice(start + key.length, end));
}

/**
 * Turns NYT's `hard` block into a library entry, or throws. A puzzle is only
 * accepted if it has exactly one solution AND that solution matches the one NYT
 * published, so a format change can't quietly ship a broken puzzle.
 */
export function toEntry(hard) {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(hard?.print_date ?? '');
  if (!date) throw new Error(`unexpected print_date: ${hard?.print_date}`);

  const puzzle = parsePuzzle(Array.from(hard.puzzle_data.puzzle).join(''));
  if (!puzzle) throw new Error('puzzle is not 81 cells');

  const grid = Array.from(puzzle, Number);
  const n = countSolutions(grid, 2);
  if (n !== 1) throw new Error(`puzzle has ${n === 0 ? 'no' : 'multiple'} solutions`);

  const published = Array.from(hard.puzzle_data.solution).join('');
  if (solve(grid).join('') !== published) throw new Error("our solution doesn't match NYT's published solution");

  return {
    id: `nyt-hard-${date[0]}`,
    name: `${MONTHS[+date[2] - 1]} ${+date[3]}, ${date[1]}`,
    puzzle,
  };
}
