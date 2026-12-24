/**
 * Scoring simulation. Plays seeded practice gauntlets with simulated player archetypes against the real engine
 * (rankAll / zoneFor / explain) and the real scoring rules, to look for exploits and check difficulty and grades.
 *   npx tsx engine/eval/scoring-sim.ts [lineups=200] [seed=scoring-sim]
 *
 * Human model for rank feedback: after each guess the player knows its rank (and zone) in the mystery player's ranking.
 * "Neighbour" players pick the next guess from the nearest neighbours (engine similarity) of their best guess so far,
 * triangulate against every rank seen so far, and add Gaussian noise for imperfect memory. Hints (paid, plus the free nudge
 * after 5 guesses) are modelled as narrowing the plausible pool to the mystery player's top-K neighbours.
 */
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "../load";
import { rankAll, zoneFor, type Zone } from "../ranking";
import { explain } from "../explain";
import { practiceGauntlet, metaOf, ROUND_COUNT, type BandFile, type Meta } from "../gauntlet";
import { gradeFor, GRADES, ROUND_BASE, roundPoints } from "./v2-scoring";
import type { Player } from "../types";

export type Archetype = "expert" | "avid" | "casual" | "spammer" | "hintSpammer" | "passer";
export const ARCHETYPES: Archetype[] = ["expert", "avid", "casual", "spammer", "hintSpammer", "passer"];

export interface RoundResult { round: number; solved: boolean; guesses: number; paidHints: number; points: number }
export interface LineupResult { rounds: RoundResult[]; total: number; grade: string }

const u = loadUniverse();
const G = u.guessable;
const n = G.length;
const posOf = new Int32Array(u.players.length).fill(-1);
G.forEach((idx, k) => { posOf[idx] = k; });
const P = (k: number): Player => u.players[G[k] as number] as Player;
const fameOf = (k: number): number => P(k).stature * 2 + (P(k).pop ?? 0) + (P(k).tier > 0 ? 40 : 0);
/** Positions (into the guessable pool) from most to least famous. */
export const byFame: number[] = G.map((_, k) => k).sort((a, b) => fameOf(b) - fameOf(a) || a - b);
const fameRank = new Int32Array(n);
byFame.forEach((k, r) => { fameRank[k] = r + 1; });

interface Rk { order: Uint16Array; rank: Uint16Array }
const rkCache = new Map<number, Rk>();
/** Compact ranking by pool position: order[r] = position at rank r+1 (order[0] is the target); rank[pos] = rank. */
function rk(pos: number): Rk {
  const hit = rkCache.get(pos);
  if (hit) return hit;
  const order = Uint16Array.from(rankAll(u, G[pos] as number).order, (i) => posOf[i] as number);
  const rank = new Uint16Array(n);
  order.forEach((p, r) => { rank[p] = r + 1; });
  const out = { order, rank };
  rkCache.set(pos, out);
  return out;
}

function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 0x1_0000_0000; }; }
const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

const ZONE_ORDER: Zone[] = ["far", "deep", "three", "midrange", "paint", "rim", "target"];
const zoneLevel = (rank: number): number => ZONE_ORDER.indexOf(zoneFor(rank));
/** Hints (paid + free nudge) narrow the plausible pool to the mystery player's top-K neighbours. */
const HINT_POOL = [Infinity, 600, 250, 100, 40];

const sharesFranchise = (a: Player, b: Player): boolean => a.stints.some(([, f]) => b.stints.some(([, g]) => f === g));
function satisfies(kind: string, gp: number, hp: number): boolean {
  const g = P(gp), h = P(hp), gi = G[gp] as number, hi = G[hp] as number;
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

interface Profile {
  mode: "neighbour" | "random" | "fame";
  recall: number; // top-N famous players the player can name
  neighbours: number; // size of the neighbourhood of the best guess considered
  noise: number;
  reasons: boolean; // reads the revealed reasons as hard constraints
  patience: number; // guesses without a zone improvement before giving up (Infinity = never)
  cap: number;
  paidHints: number;
}
const PROFILES: Record<Exclude<Archetype, "passer">, Profile> = {
  expert: { mode: "neighbour", recall: n, neighbours: 25, noise: 0.3, reasons: true, patience: Infinity, cap: 150, paidHints: 0 },
  avid: { mode: "neighbour", recall: 900, neighbours: 25, noise: 0.8, reasons: false, patience: 40, cap: 100, paidHints: 0 },
  casual: { mode: "random", recall: 250, neighbours: 10, noise: 1, reasons: false, patience: 10, cap: 40, paidHints: 0 },
  spammer: { mode: "fame", recall: n, neighbours: 0, noise: 0, reasons: false, patience: Infinity, cap: n, paidHints: 0 },
  hintSpammer: { mode: "neighbour", recall: 600, neighbours: 25, noise: 0.8, reasons: false, patience: Infinity, cap: 100, paidHints: 4 },
};

function playRound(target: number, prof: Profile, seed: number): { solved: boolean; guesses: number } {
  const rand = rng(seed);
  const tr = rk(target);
  const recall = new Set(byFame.slice(0, prof.recall));
  const guessed = new Set<number>();
  const obs: { g: number; logRank: number }[] = [];
  let best = -1, bestRank = Infinity, bestZone = -1, sinceImprove = 0;
  for (let step = 1; step <= prof.cap; step++) {
    const hints = Math.min(4, prof.paidHints + (step > 5 ? 1 : 0));
    const allowed = Number.isFinite(HINT_POOL[hints]) ? new Set(Array.from(tr.order.slice(0, HINT_POOL[hints])) as number[]) : null;
    if (hints >= 4) recall.add(target); // the initials make the answer nameable
    const ok = (p: number): boolean => !guessed.has(p) && (prof.mode === "fame" || recall.has(p)) && (!allowed || allowed.has(p));
    let g = -1;
    if (prof.mode === "fame") {
      g = byFame.find((p) => !guessed.has(p)) ?? -1;
    } else if (prof.mode === "random") {
      const near = best >= 0 && rand() < 0.35;
      const pool = near ? Array.from(rk(best).order.slice(1, 1 + prof.neighbours)).filter(ok) : byFame.slice(0, prof.recall).filter(ok);
      const weights = pool.map((p) => 1 + fameOf(p) / 50);
      let roll = rand() * weights.reduce((a, b) => a + b, 0);
      for (let i = 0; i < pool.length; i++) { roll -= weights[i] as number; if (roll <= 0) { g = pool[i] as number; break; } }
      if (g < 0) g = pool[0] ?? -1;
    } else {
      let pool: number[] = best >= 0 ? Array.from(rk(best).order.slice(1, 1 + prof.neighbours + 15)).filter(ok).slice(0, prof.neighbours) : [];
      if (best < 0 || pool.length === 0) pool = byFame.slice(0, allowed ? n : 12).filter(ok).slice(0, allowed ? 12 : 12);
      if (prof.reasons && obs.length > 0) {
        const kept = pool.filter((h) => obs.every((o) => explain(u, G[target] as number, G[o.g] as number, 3).every((r) => satisfies(r.kind, o.g, h))));
        if (kept.length > 0) pool = kept;
      }
      let bs = Infinity;
      for (const h of pool) {
        let err = 0;
        for (const o of obs) { const d = Math.log(rk(o.g).rank[h] as number) - o.logRank; err += d * d; }
        const s = err + gauss(rand) * prof.noise - 0.15 * Math.log(1 + fameOf(h));
        if (s < bs) { bs = s; g = h; }
      }
    }
    if (g < 0) return { solved: false, guesses: step - 1 };
    guessed.add(g);
    if (g === target) return { solved: true, guesses: step };
    const r = tr.rank[g] as number;
    obs.push({ g, logRank: Math.log(r) });
    if (r < bestRank) bestRank = r, best = g;
    if (zoneLevel(r) > bestZone) { bestZone = zoneLevel(r); sinceImprove = 0; } else sinceImprove += 1;
    if (sinceImprove >= prof.patience) return { solved: false, guesses: step };
  }
  return { solved: false, guesses: prof.cap };
}

export function loadBands(): { bands: string[][]; meta: Map<string, Meta> } {
  const file = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
  return { bands: file.bands, meta: new Map(u.players.map((p) => [p.id, metaOf(p)] as [string, Meta])) };
}

export function playLineup(archetype: Archetype, ids: string[], seed: string): LineupResult {
  const rounds = ids.map((id, i): RoundResult => {
    const round = i + 1;
    if (archetype === "passer") return { round, solved: false, guesses: 0, paidHints: 0, points: 0 };
    const prof = PROFILES[archetype];
    const target = posOf[u.idx(id)] as number;
    const res = playRoundFor(target, prof, fnv(`${seed}:${archetype}:${round}`));
    const points = roundPoints(round, res.solved ? "solved" : "passed", res.guesses, prof.paidHints);
    return { round, solved: res.solved, guesses: res.guesses, paidHints: prof.paidHints, points };
  });
  const total = rounds.reduce((s, r) => s + r.points, 0);
  return { rounds, total, grade: gradeFor(total) };
}
const playRoundFor = playRound;

export function lineupIds(count: number, seed: string): string[][] {
  const { bands, meta } = loadBands();
  return Array.from({ length: count }, (_, i) => practiceGauntlet(`${seed}:${i}`, bands, meta, fnv));
}

export function simulate(count: number, seed: string, archetypes: Archetype[] = ARCHETYPES): Record<string, LineupResult[]> {
  const lineups = lineupIds(count, seed);
  const out: Record<string, LineupResult[]> = {};
  for (const a of archetypes) out[a] = lineups.map((ids, i) => playLineup(a, ids, `${seed}:${i}`));
  return out;
}

// ---------- statistics ----------
export const pct = (sorted: number[], q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] as number;
export const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

export interface Summary {
  total: { mean: number; median: number; p10: number; p90: number };
  grades: Record<string, number>;
  guessesByRound: number[];
  solvedGuessesByRound: number[];
  solveRateByRound: number[];
  within: Record<number, number>;
}
export function summarize(results: LineupResult[]): Summary {
  const totals = results.map((r) => r.total).sort((a, b) => a - b);
  const grades: Record<string, number> = Object.fromEntries(GRADES.map((g) => [g.name, 0]));
  for (const r of results) grades[r.grade] = (grades[r.grade] as number) + 1;
  for (const g of Object.keys(grades)) grades[g] = (grades[g] as number) / results.length;
  const col = (i: number): RoundResult[] => results.map((r) => r.rounds[i] as RoundResult);
  const all = results.flatMap((r) => r.rounds);
  const within: Record<number, number> = {};
  for (const k of [5, 10, 20, 50]) within[k] = all.filter((r) => r.solved && r.guesses <= k).length / all.length;
  return {
    total: { mean: mean(totals), median: pct(totals, 0.5), p10: pct(totals, 0.1), p90: pct(totals, 0.9) },
    grades,
    guessesByRound: Array.from({ length: ROUND_COUNT }, (_, i) => mean(col(i).map((r) => r.guesses))),
    solvedGuessesByRound: Array.from({ length: ROUND_COUNT }, (_, i) => mean(col(i).filter((r) => r.solved).map((r) => r.guesses))),
    solveRateByRound: Array.from({ length: ROUND_COUNT }, (_, i) => mean(col(i).map((r) => (r.solved ? 1 : 0)))),
    within,
  };
}

/** Share of one round's plays solved within k guesses. */
export function roundWithin(results: LineupResult[], round: number, k: number): number {
  return mean(results.map((r) => { const rr = r.rounds[round - 1] as RoundResult; return rr.solved && rr.guesses <= k ? 1 : 0; }));
}

/** Re-scores recorded plays under a different efficiency floor (what-if for the exploit analysis). */
export function rescoreWithFloor(results: LineupResult[], floor: number): number[] {
  return results.map((r) => r.rounds.reduce((sum, rr) => {
    if (!rr.solved) return sum;
    const base = ROUND_BASE[rr.round - 1] as number;
    const eff = Math.max(floor, Math.min(1, 1 - 0.04 * Math.max(0, rr.guesses - 1) - 0.12 * rr.paidHints));
    return sum + Math.round((base * eff) / 10) * 10;
  }, 0));
}

/** Pool position fame rank of each band's players: a model-free difficulty proxy (what the spammer pays). */
export function bandFameRanks(): number[][] {
  return loadBands().bands.map((band) => band.map((id) => fameRank[posOf[u.idx(id)] as number] as number));
}

function main(): void {
  const count = Number(process.argv[2] ?? 200);
  const seed = process.argv[3] ?? "scoring-sim";
  const res = simulate(count, seed);
  const f = (x: number, d = 1): string => x.toFixed(d);
  const out: Record<string, Summary> = {};
  for (const a of ARCHETYPES) out[a] = summarize(res[a] as LineupResult[]);
  console.log(JSON.stringify({ count, seed, summaries: out, fameRankMedianByBand: bandFameRanks().map((b) => [...b].sort((x, y) => x - y)[Math.floor(b.length / 2)]) }, null, 1));
  const sp = res.spammer as LineupResult[], ca = res.casual as LineupResult[], ex = res.expert as LineupResult[];
  const beats = (a: LineupResult[], b: LineupResult[]): number => a.filter((r, i) => r.total > (b[i] as LineupResult).total).length / a.length;
  console.log(`spammer>casual ${f(beats(sp, ca), 3)}  spammer>expert ${f(beats(sp, ex), 3)}`);
}

if (process.argv[1]?.endsWith("scoring-sim.ts")) main();
