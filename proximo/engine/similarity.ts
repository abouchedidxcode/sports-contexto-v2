import type { Pack, Player } from "./types";
import { WEIGHTS as W } from "./weights";

const foldName = (s: string): string => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

export type ComponentKey =
  | "teammate" | "franchise" | "era" | "debutClass" | "college" | "country"
  | "position" | "stature" | "accolades" | "family" | "tags" | "coTeammates";

export interface Components {
  teammate: number; franchise: number; era: number; debutClass: number; college: number; country: number;
  position: number; stature: number; accolades: number; family: number; tags: number; coTeammates: number;
}

export interface Edge { seasons: number; games: number; last: number }

const ZERO = (): Components => ({
  teammate: 0, franchise: 0, era: 0, debutClass: 0, college: 0, country: 0,
  position: 0, stature: 0, accolades: 0, family: 0, tags: 0, coTeammates: 0,
});

/** Indexes derived once from a Pack; scoring is then pure and synchronous. */
export class Universe {
  readonly players: Player[];
  readonly indexById = new Map<string, number>();
  readonly teammates: Map<number, Edge>[];
  readonly family: Map<number, string>[];
  readonly franchiseSeasons: Map<string, number>[];
  readonly guessable: number[];

  constructor(readonly pack: Pack) {
    this.players = pack.players;
    this.players.forEach((p, i) => this.indexById.set(p.id, i));
    this.teammates = this.players.map(() => new Map());
    this.family = this.players.map(() => new Map());
    for (const [a, b, seasons, games, last] of pack.teammates) {
      this.teammates[a]?.set(b, { seasons, games, last });
      this.teammates[b]?.set(a, { seasons, games, last });
    }
    for (const [a, b, rel] of pack.family) {
      this.family[a]?.set(b, rel);
      this.family[b]?.set(a, rel);
    }
    this.franchiseSeasons = this.players.map((p) => {
      const m = new Map<string, number>();
      const seen = new Set<string>();
      for (const [season, fr] of p.stints) {
        const k = `${season}|${fr}`;
        if (seen.has(k)) continue;
        seen.add(k);
        m.set(fr, (m.get(fr) ?? 0) + 1);
      }
      return m;
    });
    this.guessable = this.players.map((p, i) => (p.guessable ? i : -1)).filter((i) => i >= 0);
  }

  private byFolded: Map<string, number> | null = null;

  /** Accent-insensitive lookup by display name ("Luka Doncic" finds "Luka Dončić"). Throws when unknown. */
  findByName(name: string): number {
    this.byFolded ??= new Map(this.players.map((p, i) => [foldName(p.name), i] as [string, number]).reverse());
    const i = this.byFolded.get(foldName(name));
    if (i === undefined) throw new Error(`unknown player name: ${name}`);
    return i;
  }

  idx(id: string): number {
    const i = this.indexById.get(id);
    if (i === undefined) throw new Error(`unknown player id: ${id}`);
    return i;
  }
}

/** Left-censored players (debut clipped at 1970) are placed by their last season instead. */
const primeMid = (p: Player): number => (p.lc ? p.last - 5 : (p.debut + Math.min(p.last, p.debut + W.era.primeWindow)) / 2);
const adjacent = (a: string, b: string): boolean => (a === "F" && b !== "F") || (b === "F" && a !== "F");

/** Context links (teammate/franchise/co-teammate) matter more when both players are notable. Symmetric: uses the lesser stature. */
const salience = (a: Player, b: Player): number =>
  W.salience.floor + (1 - W.salience.floor) * Math.min(1, Math.min(a.stature, b.stature) / W.salience.fullAtStature);

/** Years between two players' career primes (left-censored players placed by last season). */
export const eraGapYears = (a: Player, b: Player): number => Math.abs(primeMid(a) - primeMid(b));
export const careerOverlapYears = (a: Player, b: Player): number => Math.max(0, Math.min(a.last, b.last) - Math.max(a.debut, b.debut) + 1);

function teammatePoints(u: Universe, ai: number, bi: number): number {
  const e = u.teammates[ai]?.get(bi);
  if (!e) return 0;
  const w = W.teammate;
  let pts = w.perSqrtSeason * Math.sqrt(Math.min(e.seasons, w.seasonCap));
  if (e.games >= 0) pts *= Math.max(w.minGameFactor, Math.min(1, e.games / w.gamesRamp));
  const a = u.players[ai] as Player;
  const b = u.players[bi] as Player;
  if (a.stature >= w.coreStature && b.stature >= w.coreStature) pts += w.coreBonus;
  return pts;
}

function franchisePoints(u: Universe, ai: number, bi: number): number {
  if (u.teammates[ai]?.has(bi)) return 0;
  let total = 0;
  const fb = u.franchiseSeasons[bi] as Map<string, number>;
  for (const [fr, sa] of u.franchiseSeasons[ai] as Map<string, number>) {
    const sb = fb.get(fr);
    if (sb) total += Math.min(W.franchise.perFranchiseCap, W.franchise.perSqrtSeason * Math.sqrt(Math.min(sa, sb)));
  }
  return Math.min(W.franchise.totalCap, total);
}

function coTeammatePoints(u: Universe, ai: number, bi: number): number {
  const na = u.teammates[ai] as Map<number, Edge>;
  const nb = u.teammates[bi] as Map<number, Edge>;
  const [small, large] = na.size <= nb.size ? [na, nb] : [nb, na];
  let count = 0;
  for (const z of small.keys()) {
    if (z !== ai && z !== bi && large.has(z) && (u.players[z] as Player).stature >= W.coTeammates.minStature) count += 1;
  }
  return Math.min(W.coTeammates.cap, W.coTeammates.scale * Math.pow(count, W.coTeammates.exponent));
}

export function sharedTags(a: Player, b: Player): string[] {
  return W.tags.shareable.filter((t) => a.tags.includes(t) && b.tags.includes(t));
}

export function score(u: Universe, ai: number, bi: number): Components {
  const a = u.players[ai] as Player;
  const b = u.players[bi] as Player;
  const c = ZERO();
  const sal = salience(a, b);
  c.teammate = teammatePoints(u, ai, bi) * sal;
  c.franchise = franchisePoints(u, ai, bi) * sal;

  const d = Math.abs(primeMid(a) - primeMid(b));
  const overlap = Math.max(0, Math.min(a.last, b.last) - Math.max(a.debut, b.debut) + 1);
  c.era = W.era.max * Math.exp(-Math.pow(d / W.era.sigmaYears, 2)) + Math.min(W.era.overlapCap, overlap * W.era.overlapPerYear);

  const dd = a.lc || b.lc ? 99 : Math.abs(a.debut - b.debut);
  c.debutClass = dd === 0 ? W.debutClass.same : dd === 1 ? W.debutClass.plusMinusOne : dd === 2 ? W.debutClass.plusMinusTwo : 0;

  if (a.college && a.college === b.college) c.college = W.college.same;
  if (a.country && a.country === b.country && a.country !== "USA") c.country = W.country.sameNonUsa;

  if (a.group === b.group) c.position = W.position.sameGroup;
  else if (adjacent(a.group, b.group)) c.position = W.position.adjacentGroup;
  if (a.positions.some((p) => b.positions.includes(p))) c.position += W.position.sharedPrecise;

  const fade = W.eraFade.floor + (1 - W.eraFade.floor) * Math.exp(-Math.pow(d / W.eraFade.sigmaYears, 2));
  c.stature =
    W.stature.simMax * Math.pow(1 - Math.abs(a.stature - b.stature) / 100, W.stature.simExponent) +
    W.stature.fameMax * Math.pow((a.stature * b.stature) / 10000, W.stature.fameExponent) * fade;

  const ha = a.honors;
  const hb = b.honors;
  let acc = 0;
  if (ha.mvp > 0 && hb.mvp > 0) acc += W.accolades.mvp;
  if (ha.fmvp > 0 && hb.fmvp > 0) acc += W.accolades.fmvp;
  if (ha.champs >= 3 && hb.champs >= 3) acc += W.accolades.multiChamp;
  if (ha.hof && hb.hof) acc += W.accolades.hof;
  c.accolades = Math.min(W.accolades.cap, acc) * fade + (ha.dpoy > 0 && hb.dpoy > 0 ? W.roleTwin.bothDpoy : 0);

  const rel = u.family[ai]?.get(bi);
  if (rel) c.family = rel === "father_son" ? W.family.father_son : rel === "brothers" ? W.family.brothers : W.family.other;

  c.tags = Math.min(W.tags.cap, sharedTags(a, b).length * W.tags.perShared);
  c.coTeammates = coTeammatePoints(u, ai, bi) * sal;
  return c;
}

export const total = (c: Components): number =>
  c.teammate + c.franchise + c.era + c.debutClass + c.college + c.country + c.position + c.stature + c.accolades + c.family + c.tags + c.coTeammates;

/** Components that carry real relationship evidence (era/position/stature alone are "background"). */
export const evidenceCount = (c: Components): number =>
  [c.teammate, c.franchise, c.debutClass, c.college, c.country, c.accolades, c.family, c.tags, c.coTeammates].filter((x) => x > 0).length;
