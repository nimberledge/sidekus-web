// How far does the human-logic solver get? Runs cumulative technique stages over
// puzzle sets and reports, per stage, how many more puzzles it solves.
//
//   node scripts/human-stats.mjs nyt                       # the committed NYT archive
//   node scripts/human-stats.mjs wiki=/path/to/top50000.txt --limit=5000
//   node scripts/human-stats.mjs nyt wiki=... --dump=stuck.txt --no-carry
//
// Sources: `nyt` (src/data/nyt-daily.json + optional src/data/nyt.json), or
// `label=path` to a .json array of {puzzle} or a text file with one 81-char puzzle per line.
//
// Every step is checked against the puzzle's true solution, so an unsound
// technique shows up as `unsound` > 0 rather than as a quietly wrong hint.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { solveLogically, techniquesWith } from '../src/lib/human/index.js';
import { countSolutions, solve } from '../src/lib/solver.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Cumulative stages, easiest first.
const STAGES = [
  { name: 'Singles', add: ['full-house', 'last-digit', 'hidden-single-box', 'hidden-single-line', 'naked-single'] },
  { name: '+ Pointing/Claiming', add: ['pointing', 'claiming'] },
  { name: '+ Naked/Hidden Pairs', add: ['naked-pair', 'hidden-pair'] },
  { name: '+ Naked/Hidden Triples', add: ['naked-triple', 'hidden-triple'] },
  { name: '+ X-Wing', add: ['x-wing'] },
  { name: '+ Swordfish', add: ['swordfish'] },
  { name: '+ Skyscraper/Kite/Turbot', add: ['skyscraper', 'two-string-kite', 'turbot-fish'] },
  { name: '+ XY/XYZ-Wing', add: ['xy-wing', 'xyz-wing'] },
  { name: '+ Quads/Jellyfish', add: ['naked-quad', 'hidden-quad', 'jellyfish'] },
];

function loadSource(spec, limit) {
  let label = spec;
  let puzzles;
  if (spec === 'nyt') {
    const files = ['src/data/nyt-daily.json', 'src/data/nyt.json'].map((f) => join(root, f)).filter(existsSync);
    const byId = new Map();
    for (const f of files) for (const p of JSON.parse(readFileSync(f, 'utf8'))) byId.set(p.id, p.puzzle);
    puzzles = [...byId.values()];
  } else {
    const eq = spec.indexOf('=');
    if (eq < 0) throw new Error(`source must be "nyt" or label=path, got ${spec}`);
    label = spec.slice(0, eq);
    const path = spec.slice(eq + 1);
    const text = readFileSync(path, 'utf8');
    puzzles = path.endsWith('.json')
      ? JSON.parse(text).map((p) => p.puzzle ?? p)
      : text.split(/\r?\n/).map((l) => l.trim().slice(0, 81)).filter((l) => /^[0-9.]{81}$/.test(l));
  }
  puzzles = puzzles.map((p) => p.replace(/\./g, '0'));
  return { label, puzzles: limit ? puzzles.slice(0, limit) : puzzles };
}

/** Solve with a technique set and check every step against `solution`. Returns the run plus a count of unsound steps. */
function run(puzzle, techniques, solution) {
  let unsound = 0;
  const run = solveLogically(puzzle, {
    techniques,
    onStep: solution
      ? (step) => {
          for (const { cell, digit } of step.placements) if (solution[cell] !== digit) unsound++;
          for (const { cell, digit } of step.eliminations) if (solution[cell] === digit) unsound++;
        }
      : null,
  });
  return { ...run, unsound };
}

function analyse({ label, puzzles }, { carry, dump }) {
  console.log(`\n=== ${label}: ${puzzles.length} puzzles ===`);
  const n = puzzles.length;
  const solutions = puzzles.map((p) => {
    const vals = Array.from(p, Number);
    return countSolutions(vals, 2) === 1 ? solve(vals) : null; // verify only unique puzzles
  });
  const nonUnique = solutions.filter((s) => !s).length;
  if (nonUnique) console.log(`(${nonUnique} puzzles are not uniquely solvable: soundness is not checked on them)`);

  const firstStage = new Array(n).fill(-1); // first stage that solved each puzzle
  const stuckCells = new Array(n).fill(0); // empty cells left at the final stage
  let unsoundTotal = 0;
  let invalidTotal = 0;
  const rows = [];
  let enabled = [];
  let prevSolved = 0;

  STAGES.forEach((stage, si) => {
    enabled = [...enabled, ...stage.add];
    const techniques = techniquesWith(enabled);
    const t0 = performance.now();
    let solved = 0;
    for (let i = 0; i < n; i++) {
      if (carry && firstStage[i] >= 0) {
        solved++;
        continue;
      }
      const r = run(puzzles[i], techniques, solutions[i]);
      unsoundTotal += r.unsound;
      if (r.invalid) invalidTotal++;
      if (r.solved) {
        solved++;
        if (firstStage[i] < 0) firstStage[i] = si;
      } else if (si === STAGES.length - 1) {
        stuckCells[i] = r.state ? r.state.vals.filter((v) => !v).length : 81;
      }
    }
    const secs = (performance.now() - t0) / 1000;
    rows.push({ stage: stage.name, solved, gain: solved - prevSolved, pct: ((100 * solved) / n).toFixed(2), secs: secs.toFixed(1) });
    prevSolved = solved;
  });

  const w = Math.max(...rows.map((r) => r.stage.length));
  console.log(`${'stage'.padEnd(w)}  ${'solved'.padStart(7)}  ${'%'.padStart(6)}  ${'gain'.padStart(6)}  secs`);
  for (const r of rows) {
    console.log(`${r.stage.padEnd(w)}  ${String(r.solved).padStart(7)}  ${r.pct.padStart(6)}  ${('+' + r.gain).padStart(6)}  ${r.secs}`);
  }
  const stuck = firstStage.filter((s) => s < 0).length;
  console.log(`unsolved by everything: ${stuck} (${((100 * stuck) / n).toFixed(2)}%)`);
  if (stuck) {
    const left = stuckCells.filter((c) => c > 0);
    console.log(`  avg empty cells left when stuck: ${(left.reduce((a, b) => a + b, 0) / left.length).toFixed(1)}`);
  }
  console.log(`soundness: ${unsoundTotal} unsound steps, ${invalidTotal} contradictions ${unsoundTotal || invalidTotal ? '  <-- BUG' : '(clean)'}`);
  if (dump) {
    const lines = puzzles.filter((_, i) => firstStage[i] < 0);
    writeFileSync(dump.replace(/(\.\w+)?$/, `.${label}$1`), lines.join('\n') + '\n');
    console.log(`  wrote ${lines.length} stuck puzzles to ${dump.replace(/(\.\w+)?$/, `.${label}$1`)}`);
  }
  return { rows, firstStage };
}

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const limit = flag('limit') ? Number(flag('limit')) : 0;
const opts = { carry: !args.includes('--no-carry'), dump: flag('dump') ?? null };
const sources = args.filter((a) => !a.startsWith('--'));
if (!sources.length) sources.push('nyt');

for (const s of sources) analyse(loadSource(s, limit), opts);
