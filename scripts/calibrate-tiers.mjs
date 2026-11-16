// Per-tier generation cost and hit rate.   node scripts/calibrate-tiers.mjs --n=200 --seed=1
import { TIERS, generateTier } from '../src/lib/generate.js';
const args = process.argv.slice(2);
const flag = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const N = Number(flag('n', 200));
let s = Number(flag('seed', 1));
const rng = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const tier of TIERS) {
  const att = []; let inexact = 0, clues = 0; const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    const r = generateTier(tier, { rng });
    att.push(r.attempts); if (!r.exact) inexact++; clues += r.puzzle.replace(/0/g, '').length;
  }
  att.sort((a, b) => a - b);
  const ms = (performance.now() - t0) / N;
  console.log(`${tier.label.padEnd(7)} avg ${ms.toFixed(1)} ms  attempts avg ${(att.reduce((a, b) => a + b) / N).toFixed(1)} p95 ${att[Math.floor(N * 0.95)]} max ${att[N - 1]}  inexact ${inexact}  avg clues ${(clues / N).toFixed(1)}`);
}
