/**
 * Upper bound: a solver that perfectly knows the relatedness structure (rank of every player under every
 * hypothetical mystery player) and plays Bayesian-consistently. If even this solver cannot solve within the cap,
 * the puzzle is unfair; if it solves in 2-3 guesses the game is trivially deducible by someone with perfect recall.
 */
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "../load";
import { rankAll } from "../ranking";

const cap = Number(process.argv[2] ?? 12);
const u = loadUniverse();
const G = u.guessable;
const pos = new Map(G.map((i, k) => [i, k]));
const n = G.length;
console.error(`building ${n}x${n} rank matrix...`);
const t0 = Date.now();
const R = new Uint16Array(n * n);
G.forEach((ti, a) => {
  const r = rankAll(u, ti);
  r.order.forEach((pi, k) => { R[a * n + (pos.get(pi) as number)] = k + 1; });
});
console.error(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

const pools = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
const fame = (k: number): number => (u.players[G[k] as number] as { stature: number; pop: number | null }).stature;
const openers = G.map((_, k) => k).sort((a, b) => fame(b) - fame(a)).slice(0, 12);

function solve(targetK: number, openerK: number): number | null {
  const alive = new Float64Array(n); // accumulated squared log-rank error per hypothesis
  const guessed = new Set<number>();
  let g = openerK === targetK ? openers[1] as number : openerK;
  for (let step = 1; step <= cap; step++) {
    guessed.add(g);
    if (g === targetK) return step;
    const obs = Math.log(R[targetK * n + g] as number);
    for (let h = 0; h < n; h++) { const d = Math.log(R[h * n + g] as number) - obs; alive[h] = (alive[h] as number) + d * d; }
    let best = -1, bs = Infinity;
    for (let h = 0; h < n; h++) if (!guessed.has(h) && (alive[h] as number) < bs) { bs = alive[h] as number; best = h; }
    g = best;
  }
  return null;
}

const res: Record<string, unknown> = { cap };
for (const tier of ["1", "2", "3"]) {
  const ids = pools.tiers[tier] ?? [];
  const steps = ids.map((id, i) => solve(pos.get(u.idx(id)) as number, openers[i % openers.length] as number));
  const ok = steps.filter((s): s is number => s !== null).sort((a, b) => a - b);
  res[`tier${tier}`] = { n: ids.length, solveRate: +(ok.length / ids.length).toFixed(3), median: ok[Math.floor(ok.length / 2)], p90: ok[Math.floor(ok.length * 0.9)], mean: +(ok.reduce((a, b) => a + b, 0) / ok.length).toFixed(2) };
}
console.log(JSON.stringify(res, null, 1));
