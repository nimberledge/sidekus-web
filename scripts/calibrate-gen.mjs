// Calibration: how hard are puzzles from the *current* generator, per clue target?
// Buckets each puzzle by the hardest technique its easiest-first human solve needs.
//
//   node scripts/calibrate-gen.mjs --n=500 --clues=38,32,27,23 --seed=1
import { generate } from '../src/lib/solver.js';
import { ratePuzzle } from '../src/lib/human/rate.js';
import { TECHNIQUES } from '../src/lib/human/index.js';

const args = process.argv.slice(2);
const flag = (name, dflt) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? dflt;
const N = Number(flag('n', 200));
const CLUES = flag('clues', '38,32,27,23').split(',').map(Number);
const SEED = Number(flag('seed', 1));

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const order = TECHNIQUES.map((t) => t.id);
for (const clues of CLUES) {
  const rng = mulberry(SEED + clues);
  const hist = new Map(); // hardest id (or 'UNSOLVED') -> count
  const actual = [];
  let ms = 0;
  for (let i = 0; i < N; i++) {
    const t0 = performance.now();
    const { puzzle } = generate({ clues, rng });
    ms += performance.now() - t0;
    actual.push(puzzle.replace(/0/g, '').length);
    const r = ratePuzzle(puzzle);
    const key = r.solved ? r.hardest ?? 'full-house' : 'UNSOLVED';
    hist.set(key, (hist.get(key) ?? 0) + 1);
  }
  const avg = actual.reduce((a, b) => a + b, 0) / N;
  console.log(`\n=== target ${clues} clues: ${N} puzzles, actual clues avg ${avg.toFixed(1)} (min ${Math.min(...actual)}, max ${Math.max(...actual)}), gen ${(ms / N).toFixed(0)} ms each ===`);
  let cum = 0;
  for (const id of [...order, 'UNSOLVED']) {
    const c = hist.get(id);
    if (!c) continue;
    cum += c;
    const t = TECHNIQUES.find((x) => x.id === id);
    console.log(`  ${(t ? `${id} (${t.rating})` : id).padEnd(28)} ${String(c).padStart(5)}  ${((100 * c) / N).toFixed(1).padStart(5)}%  cum ${((100 * cum) / N).toFixed(1).padStart(5)}%`);
  }
}
