/**
 * Seven-player gauntlet: round metadata, difficulty bands, and a deterministic generator shared by the daily and practice
 * modes. Pure: all randomness comes from an injected 32-bit hash (HMAC on the server, FNV in the in-page preview).
 */
import type { Player } from "./types";
import { PLAYER_MAX } from "./scoring";

/** Difficulty names, not claims about the player: the Nth player is the Nth hardest to recall, whatever their career. */
export const ROUND_TITLES = ["WARM-UP", "EASY", "MEDIUM", "TOUGH", "HARD", "EXPERT", "FINAL BOSS"] as const;
export const ROUND_COUNT = ROUND_TITLES.length;
export const BAND_NAMES = ["Icons", "Stars", "All-Stars", "Starters", "Role players", "Historic names", "Deep cuts"] as const;

export interface RoundMeta { index: number; title: string; band: string; base: number }
export const roundMeta = (): RoundMeta[] => ROUND_TITLES.map((title, i) => ({ index: i + 1, title, band: BAND_NAMES[i] as string, base: PLAYER_MAX }));

export type Hash32 = (input: string) => number;

export interface Candidate {
  id: string;
  tier: 1 | 2 | 3;
  stature: number;
  pop: number | null;
}
export interface BandFile { version: string; bands: string[][] }

/** Recognizability (a page-view count of 5 or less means "not measured", not "unknown to fans"): how widely a casual fan would know the name (honors-based stature blended with 2024 pageviews). */
export const recognizability = (c: Candidate): number => 0.5 * c.stature + 0.5 * (c.pop !== null && c.pop > 5 ? c.pop : c.stature * 0.6);
const TIER_PRIOR: Record<1 | 2 | 3, number> = { 1: 40, 2: 20, 3: 0 };
/** Higher = easier. The editorial tier is a strong prior; recognizability orders players within and across tiers. */
export const easiness = (c: Candidate): number => recognizability(c) + TIER_PRIOR[c.tier];

/** Splits eligible candidates (those that already passed the fairness gates) into seven equal bands, easiest first. */
export function assignBands(candidates: Candidate[]): string[][] {
  const sorted = [...candidates].sort((a, b) => easiness(b) - easiness(a) || (a.id < b.id ? -1 : 1));
  const size = Math.ceil(sorted.length / ROUND_COUNT);
  return Array.from({ length: ROUND_COUNT }, (_, i) => sorted.slice(i * size, (i + 1) * size).map((c) => c.id));
}

// ---------- deterministic randomness ----------
function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffleSeeded<T>(items: readonly T[], seed: string, hash: Hash32): T[] {
  const out = [...items];
  const rand = mulberry(hash(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

// ---------- diversity ----------
export interface Meta { id: string; franchise: string; decade: number; group: string }
export function metaOf(p: Player): Meta {
  const counts = new Map<string, number>();
  for (const [, f] of p.stints) counts.set(f, (counts.get(f) ?? 0) + 1);
  const franchise = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? "";
  return { id: p.id, franchise, decade: Math.floor(p.debut / 10) * 10, group: p.group };
}
const clashes = (m: Meta, chosen: Meta[]): boolean => chosen.some((c) => c.franchise === m.franchise || (c.decade === m.decade && c.group === m.group));

/** A gauntlet is varied: no shared primary franchise, no repeated (debut decade, position group) pair. */
export function diversityOk(ids: string[], meta: Map<string, Meta>): boolean {
  const chosen: Meta[] = [];
  for (const id of ids) {
    const m = meta.get(id);
    if (!m || clashes(m, chosen)) return false;
    chosen.push(m);
  }
  return true;
}

function pick(candidates: string[], chosen: Meta[], meta: Map<string, Meta>): string {
  for (const id of candidates) {
    const m = meta.get(id);
    if (m && !clashes(m, chosen)) return id;
  }
  return candidates[0] as string; // every candidate clashed: take the schedule's own pick rather than fail
}

const scheduleCache = new Map<string, { lastUsed: Map<string, number>; days: string[][] }>();

/**
 * Daily gauntlet for puzzle day `n` (1-based). The schedule is built day by day: each round takes the band's least
 * recently used player (seeded tie-break) that does not clash with the day's earlier picks. So nobody repeats until most of
 * the band has been used, every player gets used, and every gauntlet is varied. Same inputs, same seven players.
 */
export function dailyGauntlet(n: number, bands: string[][], meta: Map<string, Meta>, seedBase: string, hash: Hash32): string[] {
  const key = `${seedBase}|${bands.map((b) => b.length).join(",")}|${bands.flat().length}`;
  let state = scheduleCache.get(key);
  if (!state) { state = { lastUsed: new Map(), days: [] }; scheduleCache.set(key, state); if (scheduleCache.size > 8) scheduleCache.delete(scheduleCache.keys().next().value as string); }
  while (state.days.length < n) {
    const day = state.days.length + 1;
    const chosen: Meta[] = [];
    const ids = bands.map((band, r) => {
      const ranked = [...band].sort((a, b) => (state.lastUsed.get(a) ?? -1e9) - (state.lastUsed.get(b) ?? -1e9) || hash(`${seedBase}:${day}:${r}:${a}`) - hash(`${seedBase}:${day}:${r}:${b}`) || (a < b ? -1 : 1));
      const id = pick(ranked, chosen, meta);
      const m = meta.get(id);
      if (m) chosen.push(m);
      state.lastUsed.set(id, day);
      return id;
    });
    state.days.push(ids);
  }
  return state.days[n - 1] as string[];
}

/** Practice gauntlet from a random seed. Deterministic given the seed (the seed travels inside a sealed token). */
export function practiceGauntlet(seed: string, bands: string[][], meta: Map<string, Meta>, hash: Hash32): string[] {
  const chosen: Meta[] = [];
  return bands.map((band, r) => {
    const id = pick(shuffleSeeded([...band].sort(), `${seed}:band${r}`, hash), chosen, meta);
    const m = meta.get(id);
    if (m) chosen.push(m);
    return id;
  });
}
