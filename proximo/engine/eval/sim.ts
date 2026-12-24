/**
 * Gameplay simulation: bot solvers play every answer-pool candidate.
 *   npx tsx engine/eval/sim.ts [cap=12]
 * Solver model: it only ever sees the rank returned for each of its own guesses. It guesses players it "knows"
 * (recall set), choosing the unguessed player whose similarity profile best matches the ranks seen so far:
 * score(x) = sum over past guesses g of w(rank_g) * sim(g, x), w(r) = 1 / (1 + log2 r)^2.
 */
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "../load";
import { rankAll } from "../ranking";
import { score, total } from "../similarity";
import type { Player } from "../types";

const cap = Number(process.argv[2] ?? 12);
const u = loadUniverse();
const known = (p: Player): number => p.stature * 2 + (p.pop ?? 0) + (p.tier > 0 ? 40 : 0);
const byFame = u.guessable.slice().sort((a, b) => known(u.players[b] as Player) - known(u.players[a] as Player));
const bots = { casual: byFame.slice(0, 250), avid: byFame.slice(0, 900), expert: byFame.slice(0, 2279) };

const sim = new Map<string, number>();
const simOf = (g: number, x: number): number => {
  const k = g < x ? `${g}|${x}` : `${x}|${g}`;
  let v = sim.get(k);
  if (v === undefined) { v = total(score(u, g, x)); sim.set(k, v); }
  return v;
};

function play(target: number, recall: number[], opener: number): { solved: boolean; guesses: number } {
  const r = rankAll(u, target);
  const guessed: number[] = [];
  const ranks: number[] = [];
  let next = opener;
  for (let step = 1; step <= cap; step++) {
    guessed.push(next);
    const rk = r.rankOf.get(next) as number;
    ranks.push(rk);
    if (next === target) return { solved: true, guesses: step };
    let best = -1, bestS = -Infinity;
    for (const x of recall) {
      if (guessed.includes(x)) continue;
      let s = 0;
      for (let k = 0; k < guessed.length; k++) s += simOf(guessed[k] as number, x) / Math.pow(1 + Math.log2(ranks[k] as number), 2);
      if (s > bestS) { bestS = s; best = x; }
    }
    next = best;
  }
  return { solved: false, guesses: cap };
}

const pools = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
const out: Record<string, unknown> = { cap };
const detail: { id: string; tier: number; bot: string; solved: boolean; guesses: number }[] = [];
for (const [botName, recall] of Object.entries(bots)) {
  for (const tier of ["1", "2", "3"] as const) {
    const ids = pools.tiers[tier] ?? [];
    const results = ids.map((id, n) => {
      const t = u.idx(id);
      const openers = byFame.slice(0, 12).filter((x) => x !== t);
      const res = play(t, recall.includes(t) ? recall : [...recall, t], openers[n % openers.length] as number);
      detail.push({ id, tier: Number(tier), bot: botName, ...res });
      return res;
    });
    const solvedG = results.filter((x) => x.solved).map((x) => x.guesses).sort((a, b) => a - b);
    out[`${botName}-tier${tier}`] = {
      n: results.length,
      solveRate: +(solvedG.length / Math.max(1, results.length)).toFixed(3),
      median: solvedG[Math.floor(solvedG.length / 2)] ?? null,
      p90: solvedG[Math.floor(solvedG.length * 0.9)] ?? null,
      mean: +(solvedG.reduce((a, b) => a + b, 0) / Math.max(1, solvedG.length)).toFixed(2),
    };
  }
}
fs.writeFileSync(path.join(process.cwd(), "data/pack/sim-detail.json"), JSON.stringify(detail));
console.log(JSON.stringify(out, null, 1));
