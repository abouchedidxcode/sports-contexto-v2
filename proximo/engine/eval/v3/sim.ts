/**
 * Proximo v3 simulation. Plays seeded Connected 7 practice chains with simulated archetypes against the real engine
 * (rankAll, linksFor, qualifierSet) and records raw play: guesses, fits (with fame rank), Called Shots and heat.
 * Points, par and records are applied afterwards by engine/eval/v3/report.ts, so one run can score many configurations.
 *
 * Human model: the player reads the starting clue and guesses among the players they can recall who fit it, triangulating
 * on every rank seen so far (as in scoring-sim.ts). Hints narrow the plausible pool to the mystery player's top-K neighbours;
 * the fourth hint makes the answer nameable. Round 1 has no link, so it is played as an open hunt.
 */
import { loadUniverse } from "../../load";
import { rankAll } from "../../ranking";
import { linksFor } from "../../carryover";
import { practiceChain } from "../../chain";
import { qualifierSet, type LinkKind } from "../../connections";
import { ROUND_COUNT, type BandFile, type Hash32 } from "../../gauntlet";
import { HINT_COUNT } from "../../../lib/shared/config";
import { DEFAULT_CONFIG, nextStreak, isOnFire, type ClockMode } from "./rules";
import type { Player } from "../../types";
import fs from "node:fs";
import path from "node:path";

export type V3Archetype = "casual" | "casualHints" | "avid" | "expert" | "fitFarmer" | "spammer" | "passer";
export const V3_ARCHETYPES: V3Archetype[] = ["casual", "casualHints", "avid", "expert", "fitFarmer", "spammer", "passer"];

export interface GamePlay {
  round: number;
  outcome: "made" | "called" | "passed";
  guesses: number;
  paidHints: number;
  onFireAtMake: boolean;
  /** Fame ranks of guesses that fit the starting clue while the game was live, in guess order. */
  fits: number[];
  clueSize: number;
  /** Shot clocks that ran out during this game. */
  expiries: number;
  /** Hints showing when the game ended (clock-driven variant: one per expired clock). */
  hintsAtEnd: number;
}
export interface NightPlay { games: GamePlay[]; calledShots: number; expiries: number }

/** Called Shot eligibility. `minAhead` 1 lets the very next game count; 2 skips it (chain neighbours are linked by construction). */
export interface CalledShotRule { maxRank: number; dailyCap: number; minAhead: number }
export const DEFAULT_CALLED_RULE: CalledShotRule = { maxRank: DEFAULT_CONFIG.calledShotMaxRank, dailyCap: DEFAULT_CONFIG.calledShotDailyCap, minAhead: DEFAULT_CONFIG.calledShotMinAhead };

const u = loadUniverse();
const G = u.guessable;
const n = G.length;
const posOf = new Int32Array(u.players.length).fill(-1);
G.forEach((idx, k) => { posOf[idx] = k; });
const P = (k: number): Player => u.players[G[k] as number] as Player;
const fameOf = (k: number): number => P(k).stature * 2 + (P(k).pop ?? 0) + (P(k).tier > 0 ? 40 : 0);
const byFame: number[] = G.map((_, k) => k).sort((a, b) => fameOf(b) - fameOf(a) || a - b);
export const fameRank = new Int32Array(n);
byFame.forEach((k, r) => { fameRank[k] = r + 1; });
export const poolSize = n;

interface Rk { order: Uint16Array; rank: Uint16Array }
const rkCache = new Map<number, Rk>();
function rk(pos: number): Rk {
  const hit = rkCache.get(pos);
  if (hit) return hit;
  const order = Uint16Array.from([pos, ...rankAll(u, G[pos] as number).order.map((i) => posOf[i] as number)]);
  const rank = new Uint16Array(n);
  order.forEach((p, r) => { rank[p] = r + 1; });
  const out = { order, rank };
  rkCache.set(pos, out);
  return out;
}

function rng(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 0x1_0000_0000; }; }
const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
export const fnv: Hash32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Every round opens with a free era-and-role line, so the clock drops at most HINT_COUNT - 1 hints and 0 clock hints already narrows the pool. */
export const MAX_CLOCK_HINTS = HINT_COUNT - 1;
const HINT_POOL = [600, 250, 100, 40];
/** Chance a guess's shot clock expires first, by mode (an assumption to replace with real play data). */
export const EXPIRY_RATE: Record<ClockMode, number> = { college: 0.02, pro: 0.06, expert: 0.15 };

interface Profile { recall: number; noise: number; patience: number; cap: number; paidHints: number; farm: boolean; spam: boolean }
const PROFILES: Record<Exclude<V3Archetype, "passer">, Profile> = {
  casual: { recall: 250, noise: 1, patience: 10, cap: 40, paidHints: 0, farm: false, spam: false },
  casualHints: { recall: 250, noise: 1, patience: 14, cap: 40, paidHints: 3, farm: false, spam: false },
  avid: { recall: 900, noise: 0.6, patience: 40, cap: 100, paidHints: 0, farm: false, spam: false },
  expert: { recall: n, noise: 0.3, patience: Infinity, cap: 150, paidHints: 0, farm: false, spam: false },
  fitFarmer: { recall: 900, noise: 0.6, patience: 40, cap: 120, paidHints: 0, farm: true, spam: false },
  spammer: { recall: n, noise: 0, patience: Infinity, cap: n, paidHints: 0, farm: false, spam: true },
};

interface RoundCtx { round: number; target: number; fitSet: Set<number>; future: Map<number, number>; calledMaxRank: number; guessesPerClock?: number }

function playGame(ctx: RoundCtx, prof: Profile, seed: number, mode: ClockMode, credit: (round: number) => boolean): GamePlay {
  const rand = rng(seed);
  const tr = rk(ctx.target);
  const recall = new Set(byFame.slice(0, prof.recall));
  const guessed = new Set<number>();
  const obs: { g: number; logRank: number }[] = [];
  const fits: number[] = [];
  const farmQueue = prof.farm ? [...ctx.fitSet].filter((p) => recall.has(p)).sort((a, b) => fameRank[b]! - fameRank[a]!) : [];
  let best = -1, bestRank = Infinity, sinceImprove = 0, streak = 0, expiries = 0, hintsNow = 0;
  for (let step = 1; step <= prof.cap; step++) {
    if (!ctx.guessesPerClock && rand() < EXPIRY_RATE[mode]) { streak = nextStreak(streak, "expired"); expiries += 1; }
    const hints = ctx.guessesPerClock ? Math.min(MAX_CLOCK_HINTS, Math.floor((step - 1) / ctx.guessesPerClock)) : Math.min(MAX_CLOCK_HINTS, prof.paidHints + (step > 5 ? 1 : 0));
    hintsNow = hints;
    const lim = HINT_POOL[hints] as number;
    const allowed = Number.isFinite(lim) ? new Set(Array.from(tr.order.slice(0, lim))) : null;
    if (hints >= MAX_CLOCK_HINTS) recall.add(ctx.target);
    const ok = (p: number): boolean => !guessed.has(p) && (prof.spam || recall.has(p)) && (!allowed || allowed.has(p));
    let g = -1;
    if (prof.spam) g = byFame.find((p) => !guessed.has(p)) ?? -1;
    else if (farmQueue.length > 0 && fits.length < DEFAULT_CONFIG.fitCap) g = farmQueue.shift() as number;
    else {
      let pool = ctx.fitSet.size > 0 ? [...ctx.fitSet].filter(ok) : [];
      if (pool.length === 0 && best >= 0) pool = Array.from(rk(best).order.slice(1, 41)).filter(ok);
      if (pool.length === 0) pool = byFame.filter(ok).slice(0, 12);
      let bs = Infinity;
      for (const h of pool) {
        let err = 0;
        for (const o of obs) { const d = Math.log(rk(o.g).rank[h] as number) - o.logRank; err += d * d; }
        const s = err + gauss(rand) * prof.noise - 0.15 * Math.log(1 + fameOf(h));
        if (s < bs) { bs = s; g = h; }
      }
    }
    if (g < 0 && ctx.guessesPerClock && hints < MAX_CLOCK_HINTS) { step = (hints + 1) * ctx.guessesPerClock; continue; }
    if (g < 0) return { round: ctx.round, outcome: "passed", guesses: step - 1, paidHints: prof.paidHints, onFireAtMake: false, fits, clueSize: ctx.fitSet.size, expiries, hintsAtEnd: hintsNow };
    guessed.add(g);
    const r = tr.rank[g] as number;
    streak = nextStreak(streak, r < bestRank ? "improved" : "flat");
    if (g === ctx.target) return { round: ctx.round, outcome: "made", guesses: step, paidHints: prof.paidHints, onFireAtMake: isOnFire(streak), fits, clueSize: ctx.fitSet.size, expiries, hintsAtEnd: hintsNow };
    if (ctx.fitSet.has(g)) fits.push(fameRank[g] as number);
    const later = ctx.future.get(g);
    if (later !== undefined && r <= ctx.calledMaxRank) credit(later);
    obs.push({ g, logRank: Math.log(r) });
    if (r < bestRank) { bestRank = r; best = g; sinceImprove = 0; } else sinceImprove += 1;
    if (!ctx.guessesPerClock && sinceImprove >= prof.patience) break;
  }
  return { round: ctx.round, outcome: "passed", guesses: Math.min(prof.cap, guessed.size), paidHints: prof.paidHints, onFireAtMake: false, fits, clueSize: ctx.fitSet.size, expiries, hintsAtEnd: hintsNow };
}

/** Players who fit any of a round's starting-clue links (positions in the guessable pool). */
function fitSetFor(ids: string[], round: number): Set<number> {
  const out = new Set<number>();
  for (const link of linksFor(u, ids, round)) {
    const anchor = u.idx(ids[link.withRound - 1] as string);
    for (const j of qualifierSet(u, anchor, link.kind as LinkKind)) if (posOf[j]! >= 0) out.add(posOf[j] as number);
  }
  return out;
}

export function playNight(archetype: V3Archetype, ids: string[], seed: string, mode: ClockMode = "college", rule: CalledShotRule = DEFAULT_CALLED_RULE, guessesPerClock?: number): NightPlay {
  if (archetype === "passer") return { games: ids.map((_, i) => ({ round: i + 1, outcome: "passed", guesses: 0, paidHints: 0, onFireAtMake: false, fits: [], clueSize: 0, expiries: 0, hintsAtEnd: 0 })), calledShots: 0, expiries: 0 };
  const prof = PROFILES[archetype];
  const targets = ids.map((id) => posOf[u.idx(id)] as number);
  const credited = new Set<number>();
  const credit = (round: number): boolean => {
    if (credited.has(round) || credited.size >= rule.dailyCap) return false;
    credited.add(round);
    return true;
  };
  const games: GamePlay[] = [];
  let expiries = 0;
  for (let round = 1; round <= ROUND_COUNT; round++) {
    if (credited.has(round)) { games.push({ round, outcome: "called", guesses: 0, paidHints: 0, onFireAtMake: false, fits: [], clueSize: 0, expiries: 0, hintsAtEnd: 0 }); continue; }
    const future = new Map<number, number>();
    targets.forEach((t, i) => { if (i + 1 >= round + rule.minAhead && !credited.has(i + 1)) future.set(t, i + 1); });
    const ctx: RoundCtx = { round, target: targets[round - 1] as number, fitSet: round > 1 ? fitSetFor(ids, round) : new Set(), future, calledMaxRank: rule.maxRank, guessesPerClock };
    ctx.fitSet.delete(ctx.target);
    const game = playGame(ctx, prof, fnv(`${seed}:${archetype}:${mode}:${round}`), mode, credit);
    expiries += game.expiries;
    games.push(game);
  }
  return { games, calledShots: credited.size, expiries };
}

export function chainIds(count: number, seed: string): string[][] {
  const file = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
  return Array.from({ length: count }, (_, i) => practiceChain(u, file.bands, `${seed}:${i}`, fnv));
}
