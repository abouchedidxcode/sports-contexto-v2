/**
 * Human-model solver. Between the naive hill-climber (sim.ts) and the perfect-knowledge ceiling (ceiling.ts).
 *   npx tsx engine/eval/human-sim.ts [cap=12]
 * The solver reads BOTH the rank and the revealed reasons (teammate / franchise / college / country / rookie class / family),
 * treats each reason as a hard constraint on the mystery player, then guesses the best-fitting player it can recall.
 * `noise` models imperfect basketball memory: Gaussian jitter on its sense of how related two players are.
 */
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "../load";
import { rankAll } from "../ranking";
import { explain } from "../explain";
import type { Player } from "../types";

const cap = Number(process.argv[2] ?? 12);
const u = loadUniverse();
const G = u.guessable;
const n = G.length;
const pos = new Map(G.map((i, k) => [i, k]));
const R = new Uint16Array(n * n);
G.forEach((ti, a) => rankAll(u, ti).order.forEach((pi, k) => { R[a * n + (pos.get(pi) as number)] = k + 1; }));

const P = (k: number): Player => u.players[G[k] as number] as Player;
const fameOf = (k: number): number => P(k).stature * 2 + (P(k).pop ?? 0) + (P(k).tier > 0 ? 40 : 0);
const byFame = G.map((_, k) => k).sort((a, b) => fameOf(b) - fameOf(a));

function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 0x1_0000_0000; }; }
const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

const sharesFranchise = (a: Player, b: Player): boolean => a.stints.some(([, f]) => b.stints.some(([, g]) => f === g));
function satisfies(kind: string, g: Player, gi: number, h: Player, hi: number): boolean {
  switch (kind) {
    case "teammate": return u.teammates[gi]?.has(hi) ?? false;
    case "franchise": return sharesFranchise(g, h);
    case "college": return !!g.college && g.college === h.college;
    case "country": return !!g.country && g.country === h.country;
    case "debutClass": return Math.abs(g.debut - h.debut) <= 2;
    case "family": return u.family[gi]?.has(hi) ?? false;
    default: return true;
  }
}

function play(targetK: number, recall: number[], opener: number, noise: number, seed: number): number | null {
  const r = rng(seed);
  const ti = G[targetK] as number;
  let alive = recall.filter((k) => k !== opener);
  const err = new Map<number, number>();
  let g = opener;
  for (let step = 1; step <= cap; step++) {
    if (g === targetK) return step;
    const obs = Math.log(R[targetK * n + g] as number);
    const gp = P(g);
    const gi = G[g] as number;
    const reasons = explain(u, ti, gi, 3).map((x) => x.kind);
    alive = alive.filter((h) => h !== g && reasons.every((kind) => satisfies(kind, gp, gi, P(h), G[h] as number)));
    for (const h of alive) {
      const d = Math.log(R[h * n + g] as number) - obs;
      err.set(h, (err.get(h) ?? 0) + d * d);
    }
    let best = -1, bs = Infinity;
    for (const h of alive) {
      const s = (err.get(h) as number) + (noise > 0 ? gauss(r) * noise : 0) - 0.15 * Math.log(1 + fameOf(h));
      if (s < bs) { bs = s; best = h; }
    }
    if (best < 0) return null; // reasons eliminated every recallable candidate
    g = best;
  }
  return null;
}

const pools = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
const openers = byFame.slice(0, 12);
const out: Record<string, unknown> = { cap };
const configs: [string, number, number][] = [["casual(250,noise1.0)", 250, 1.0], ["avid(900,noise0.5)", 900, 0.5], ["expert(all,noise0)", n, 0]];
for (const [name, size, noise] of configs) {
  const base = byFame.slice(0, size);
  for (const tier of ["1", "2", "3"]) {
    const ids = pools.tiers[tier] ?? [];
    let inRecall = 0;
    const steps = ids.map((id, i) => {
      const tk = pos.get(u.idx(id)) as number;
      const rec = base.includes(tk) ? (inRecall++, base) : [...base, tk]; // target is always nameable once deduced
      return play(tk, rec, openers[(i * 5) % openers.length] as number, noise, i + 1);
    });
    const ok = steps.filter((s): s is number => s !== null).sort((a, b) => a - b);
    out[`${name} tier${tier}`] = { n: ids.length, solveRate: +(ok.length / ids.length).toFixed(3), median: ok[Math.floor(ok.length / 2)], p90: ok[Math.floor(ok.length * 0.9)], mean: +(ok.reduce((a, b) => a + b, 0) / Math.max(1, ok.length)).toFixed(2) };
  }
}
console.log(JSON.stringify(out, null, 1));
