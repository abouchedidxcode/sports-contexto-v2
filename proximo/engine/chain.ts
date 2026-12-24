/**
 * Connected 7 chain generation. A chain is seven player ids, one per difficulty band (easiest first), where every
 * player after the first has a strong verified link to the player before it. The same inputs always give the same chain.
 */
import { linkPhrase, linksBetween, phraseLeaks, primaryLink, qualifierCount, type Link } from "./connections";
import { metaOf, ROUND_COUNT, type Hash32 } from "./gauntlet";
import type { Universe } from "./similarity";
import type { Player } from "./types";

/** A round after the first must leave a fan between OPENING_MIN and OPENING_MAX qualifying players to reason over (family links are exempt but limited). */
export const OPENING_MIN = 4;
/** Later rounds need a bigger qualifying set so a clue cannot pin down the answer outright (index = round number). */
export const openingMin = (round: number): number => (round >= 7 ? 18 : round >= 6 ? 14 : round >= 4 ? 8 : OPENING_MIN);
export const OPENING_MAX = 80;
/** Family links are near-gimmes: at most one per chain, and never before this round. */
export const FAMILY_FROM_ROUND = 5;
/** At most this many chain members may share a primary franchise: chains should not be one team. */
export const MAX_PER_FRANCHISE = 2;
/** At most this many of a chain's links may rest on the same team's roster. */
export const MAX_LINKS_PER_TEAM = 2;
/** The same cap for the same school: "Went to Duke" six rounds running is not a chain. */
export const MAX_LINKS_PER_SCHOOL = 2;

/** What a round's link rests on, for the per-team and per-school caps. */
const linkBasis = (u: Universe, prevIdx: number, idx: number): string | undefined => {
  const link = primaryLink(u, prevIdx, idx);
  if (link?.kind === "teammates") return link.franchises?.[0];
  if (link?.kind === "college") return `college:${(u.players[idx] as Player).college ?? ""}`;
  return undefined;
};
/** A player used in a daily chain sits out this many days when the pool allows. */
export const RECENT_DAYS = 6;
const BRANCH = 30;
const NODE_BUDGET = 60_000;

export interface ChainIssue { round: number; problem: string }

/** Everything wrong with a chain; empty means it is a valid Connected 7. */
export function validateChain(u: Universe, ids: string[]): ChainIssue[] {
  const issues: ChainIssue[] = [];
  if (ids.length !== ROUND_COUNT) issues.push({ round: 0, problem: `expected ${ROUND_COUNT} players, got ${ids.length}` });
  const seen = new Set<string>();
  const perFranchise = new Map<string, number>();
  ids.forEach((id, i) => {
    const idx = u.indexById.get(id);
    const round = i + 1;
    if (idx === undefined) { issues.push({ round, problem: `unknown player ${id}` }); return; }
    if (seen.has(id)) issues.push({ round, problem: "duplicate player" });
    seen.add(id);
    const franchise = metaOf(u.players[idx] as Player).franchise;
    perFranchise.set(franchise, (perFranchise.get(franchise) ?? 0) + 1);
    if (i === 0) return;
    const prev = u.indexById.get(ids[i - 1] as string);
    if (prev === undefined) return;
    const top = primaryLink(u, prev, idx);
    if (top && phraseLeaks(linkPhrase(top, (u.players[prev] as Player).name, u.players[idx] as Player), u.players[idx] as Player)) issues.push({ round, problem: "the link text names part of the answer" });
    const q = qualifierCount(u, prev, idx);
    if (!q) { issues.push({ round, problem: "no strong verified link to the previous player" }); return; }
    if (q.kind === "family") { if (round < FAMILY_FROM_ROUND) issues.push({ round, problem: "family link too early" }); }
    else if (q.count < openingMin(round) || q.count > OPENING_MAX) issues.push({ round, problem: `${q.count} qualifying players (needs ${openingMin(round)} to ${OPENING_MAX})` });
  });
  const linkTeams = new Map<string, number>();
  for (let i = 1; i < ids.length; i++) {
    const a = u.indexById.get(ids[i - 1] as string);
    const b = u.indexById.get(ids[i] as string);
    const basis = a === undefined || b === undefined ? undefined : linkBasis(u, a, b);
    if (basis !== undefined) linkTeams.set(basis, (linkTeams.get(basis) ?? 0) + 1);
  }
  for (const [basis, n] of linkTeams) if (n > (basis.startsWith("college:") ? MAX_LINKS_PER_SCHOOL : MAX_LINKS_PER_TEAM)) issues.push({ round: 0, problem: `${n} links rest on ${basis}` });
  for (const [franchise, n] of perFranchise) if (n > MAX_PER_FRANCHISE) issues.push({ round: 0, problem: `${n} players share ${franchise}` });
  return issues;
}

/** Links from player `round` (1-based) to any EARLIER chain member other than the one directly before, strongest first. */
export function extraLinks(u: Universe, ids: string[], round: number): { withId: string; link: Link }[] {
  const idx = u.indexById.get(ids[round - 1] as string);
  if (idx === undefined) return [];
  const out: { withId: string; link: Link }[] = [];
  for (let i = 0; i < round - 2; i++) {
    const other = u.indexById.get(ids[i] as string);
    const link = other === undefined ? undefined : linksBetween(u, other, idx)[0];
    if (link && link.strength >= 40) out.push({ withId: ids[i] as string, link });
  }
  return out.sort((a, b) => b.link.strength - a.link.strength);
}

type Order = (band: string[], round: number) => string[];

const okLink = (u: Universe, prevIdx: number, idx: number, round = 99): boolean => {
  const q = qualifierCount(u, prevIdx, idx);
  if (!q) return false;
  const top = primaryLink(u, prevIdx, idx);
  if (top && phraseLeaks(linkPhrase(top, (u.players[prevIdx] as Player).name, u.players[idx] as Player), u.players[idx] as Player)) return false;
  if (q.kind === "family") return round + 1 >= FAMILY_FROM_ROUND;
  return q.count >= openingMin(round + 1) && q.count <= OPENING_MAX;
};

const feasibleCache = new WeakMap<string[][], Set<string>[]>();
/** How many bands either side of its own a round may draw from. Links are sparse across narrow fame bands. */
export const BAND_SPREAD = 1;

const bandIndex = (bands: string[][]): Map<string, number> => {
  const map = new Map<string, number>();
  bands.forEach((band, i) => band.forEach((id) => map.set(id, i)));
  return map;
};
/** Players a round may draw from: its own band and its neighbours (the opener is always an icon). Difficulty must not go backwards along the chain (see search). */
const poolFor = (bands: string[][], round: number): string[] => (round === 0 ? (bands[0] as string[]) : bands.slice(Math.max(0, round - BAND_SPREAD), Math.min(bands.length, round + BAND_SPREAD + 1)).flat());

/**
 * Per round, the players that can still be completed into a full chain (a valid successor exists in every later round).
 * Players outside these sets are dead ends and are never offered, so the search never has to backtrack far.
 */
export function feasiblePlayers(u: Universe, bands: string[][]): Set<string>[] {
  const hit = feasibleCache.get(bands);
  if (hit) return hit;
  const band = bandIndex(bands);
  const sets: Set<string>[] = bands.map(() => new Set());
  for (const id of poolFor(bands, ROUND_COUNT - 1)) if (u.indexById.has(id)) (sets[ROUND_COUNT - 1] as Set<string>).add(id);
  for (let r = ROUND_COUNT - 2; r >= 0; r--) {
    for (const id of poolFor(bands, r)) {
      const idx = u.indexById.get(id);
      if (idx === undefined) continue;
      for (const next of sets[r + 1] as Set<string>) {
        if ((band.get(next) as number) < (band.get(id) as number)) continue;
        if (okLink(u, idx, u.indexById.get(next) as number, r + 1)) { (sets[r] as Set<string>).add(id); break; }
      }
    }
  }
  feasibleCache.set(bands, sets);
  return sets;
}

function search(u: Universe, bands: string[][], order: Order): string[] | null {
  const chosen: string[] = [];
  const ordered = new Map<number, string[]>(); // a round's order does not depend on earlier picks, so backtracking reuses it
  const orderFor = (round: number): string[] => {
    const ids = ordered.get(round) ?? order(poolFor(bands, round), round);
    ordered.set(round, ids);
    return ids;
  };
  const feasible = feasiblePlayers(u, bands);
  const band = bandIndex(bands);
  const franchise = new Map<string, number>();
  const linkTeams = new Map<string, number>();
  let nodes = 0;
  const pick = (round: number): boolean => {
    if (round === ROUND_COUNT) return true;
    const prevIdx = round === 0 ? -1 : (u.indexById.get(chosen[round - 1] as string) as number);
    let tried = 0;
    for (const id of orderFor(round)) {
      if (tried >= BRANCH || nodes++ > NODE_BUDGET) break;
      const idx = u.indexById.get(id);
      if (idx === undefined || chosen.includes(id) || !(feasible[round] as Set<string>).has(id)) continue;
      const fr = metaOf(u.players[idx] as Player).franchise;
      if ((franchise.get(fr) ?? 0) >= MAX_PER_FRANCHISE) continue;
      if (round > 0 && (!okLink(u, prevIdx, idx, round) || (band.get(id) as number) < (band.get(chosen[round - 1] as string) as number))) continue;
      const via = round > 0 ? linkBasis(u, prevIdx, idx) : undefined;
      if (via !== undefined && (linkTeams.get(via) ?? 0) >= (via.startsWith("college:") ? MAX_LINKS_PER_SCHOOL : MAX_LINKS_PER_TEAM)) continue;
      tried += 1;
      chosen.push(id);
      franchise.set(fr, (franchise.get(fr) ?? 0) + 1);
      if (via !== undefined) linkTeams.set(via, (linkTeams.get(via) ?? 0) + 1);
      if (pick(round + 1)) return true;
      chosen.pop();
      franchise.set(fr, (franchise.get(fr) ?? 1) - 1);
      if (via !== undefined) linkTeams.set(via, (linkTeams.get(via) ?? 1) - 1);
    }
    return false;
  };
  return pick(0) ? chosen : null;
}

/** Computes each key once: keys are HMACs, and calling them from the comparator made a cold server take seconds to build the schedule. */
const sortedBy = (ids: string[], key: (id: string) => number): string[] =>
  ids.map((id) => ({ id, rank: key(id) })).sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1)).map((entry) => entry.id);

/** Practice (random) chain from a seed. */
export function practiceChain(u: Universe, bands: string[][], seed: string, hash: Hash32): string[] {
  const chain = search(u, bands, (band, round) => sortedBy(band, (id) => hash(`${seed}:${round}:${id}`)));
  if (!chain) throw new Error("no valid Connected 7 chain for this seed");
  return chain;
}

const scheduleCache = new Map<string, { lastUsed: Map<string, number>; days: string[][] }>();

/** A replacement set of bands that takes over on puzzle day `fromDay`. Earlier days keep their original chains. */
export interface BandChange { fromDay: number; bands: string[][] }

/**
 * Daily chain for puzzle day `n` (1-based). Built day by day: each round prefers the band's least recently used players
 * (seeded tie-break) among those that keep the chain valid, so nobody repeats until most of their band has been used.
 * `change` swaps the bands from a given day on; usage carries across, so the sit-out holds over the switch.
 */
export function dailyChain(u: Universe, firstBands: string[][], n: number, seedBase: string, hash: Hash32, change?: BandChange): string[] {
  const sizes = (bands: string[][]): string => bands.map((b) => b.length).join(",");
  const key = `${seedBase}|${sizes(firstBands)}${change ? `|${change.fromDay}:${sizes(change.bands)}` : ""}`;
  let state = scheduleCache.get(key);
  if (!state) { state = { lastUsed: new Map(), days: [] }; scheduleCache.set(key, state); if (scheduleCache.size > 8) scheduleCache.delete(scheduleCache.keys().next().value as string); }
  while (state.days.length < n) {
    const day = state.days.length + 1;
    const bands = change && day >= change.fromDay ? change.bands : firstBands;
    const used = state.lastUsed;
    const rank = (band: string[], round: number): string[] => sortedBy(band, (id) => (used.get(id) ?? -1e9) * 1e6 + (hash(`${seedBase}:${day}:${round}:${id}`) % 1e6));
    // First try to keep everyone out for RECENT_DAYS; if the pool is too thin for that, fall back to least-recently-used.
    const chain = search(u, bands, (band, round) => rank(band.filter((id) => day - (used.get(id) ?? -1e9) > RECENT_DAYS), round)) ?? search(u, bands, rank);
    if (!chain) throw new Error(`no valid Connected 7 chain for day ${day}`);
    chain.forEach((id) => used.set(id, day));
    state.days.push(chain);
  }
  return state.days[n - 1] as string[];
}
