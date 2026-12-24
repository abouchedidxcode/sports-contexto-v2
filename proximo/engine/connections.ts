/**
 * Connected 7 relationships. Every link here is computed from project data only (roster ledger stints and teammate
 * table, editorial college/country/honors, family table). Championship years do not exist in the data, so no link
 * ever claims a title together.
 */
import { franchiseName, teamNamesAcross } from "./franchises";
import { sharedStints, span } from "./explain";
import type { Universe } from "./similarity";
import type { Player } from "./types";

export type LinkKind = "family" | "teammates" | "college" | "class" | "country" | "award";

export interface Link {
  kind: LinkKind;
  /** 0-100. 70 and up is a "strong" link that may start a round. */
  strength: number;
  /** Short description of how `b` relates to `a`, e.g. "teammates with the Warriors 2013–19". */
  detail: string;
  /** Teams and years for teammate links, e.g. "Warriors 2013–19". */
  teams?: string;
  /** Franchise ids the teammate link rests on (used to stop one team carrying a whole chain). */
  franchises?: string[];
}

export const STRONG_LINK = 60;
/** Seasons of shared roster time needed for a teammate link to count as strong. */
export const STRONG_TEAMMATE_SEASONS = 3;

/**
 * Teams and years the two players shared, from the roster ledger. The ledger can undercount (mid-season trades) or overcount
 * relative to the teammate table, so `exact` says whether the years add up to the table's season count.
 */
function sharedTeams(a: Player, b: Player, tableSeasons: number): { text: string; exact: boolean; franchises: string[] } {
  const shared = sharedStints(a, b);
  const counted = [...shared.values()].reduce((n, ys) => n + ys.length, 0);
  // Only two teams are printed, so a third shared team makes the years incomplete even when the season counts agree.
  const exact = counted === tableSeasons && shared.size <= 2;
  const text = [...shared.entries()]
    .sort((x, y) => y[1].length - x[1].length)
    .slice(0, 2)
    .map(([fr, ys]) => {
      const sorted = [...ys].sort((p, q) => p - q);
      return `${teamNamesAcross(fr, sorted)} ${span(sorted)}`;
    })
    .join(" and ");
  return { text, exact, franchises: [...shared.keys()] };
}

/** All verified links between two players, strongest first. Pure and deterministic. */
export function linksBetween(u: Universe, ai: number, bi: number): Link[] {
  if (ai === bi) return [];
  const a = u.players[ai] as Player;
  const b = u.players[bi] as Player;
  const out: Link[] = [];
  const rel = u.family[ai]?.get(bi);
  if (rel && !tokensOf(a.name).some((t) => tokensOf(b.name).includes(t))) out.push({ kind: "family", strength: 100, detail: rel === "brothers" ? "his brother" : rel === "father_son" ? (a.debut < b.debut ? "his son" : "his father") : "a family member" });
  const edge = u.teammates[ai]?.get(bi);
  if (edge && edge.seasons >= 1) {
    const strong = edge.seasons >= STRONG_TEAMMATE_SEASONS;
    const { text, exact, franchises } = sharedTeams(a, b, edge.seasons);
    const teams = text ? (exact ? text : `including ${text}`) : "";
    out.push({ kind: "teammates", strength: strong ? Math.min(95, 70 + edge.seasons * 2) : 40 + edge.seasons * 8, detail: teams ? `teammates, ${teams}` : "teammates", ...(teams ? { teams, franchises } : {}) });
  }
  if (a.college && a.college === b.college && Math.abs(a.debut - b.debut) <= 15) out.push({ kind: "college", strength: 62, detail: `went to ${a.college}` });
  if (!a.lc && !b.lc && a.debut === b.debut) out.push({ kind: "class", strength: 45, detail: `entered the league in the same year (${a.debut})` });
  if (a.country && a.country === b.country && a.country !== "USA") out.push({ kind: "country", strength: 35, detail: `from ${a.country}` });
  if (a.honors.known && b.honors.known) {
    if (a.honors.mvp > 0 && b.honors.mvp > 0) out.push({ kind: "award", strength: 40, detail: "also an NBA MVP" });
    else if (a.honors.dpoy > 0 && b.honors.dpoy > 0) out.push({ kind: "award", strength: 40, detail: "also a Defensive Player of the Year" });
  }
  return out.sort((x, y) => y.strength - x.strength);
}

/** A full sentence for the carryover and reveal screens. `anchorName` is the already-solved player; the answer is never named. */
export function linkPhrase(link: Link, anchorName: string, answer?: Player): string {
  switch (link.kind) {
    case "teammates": return link.teams ? `Teammates with ${anchorName} (${link.teams})` : `Teammates with ${anchorName}`;
    case "college": return `Went to ${answer?.college ?? "the same college"}, like ${anchorName}`;
    case "family": return `Is ${anchorName}'s ${link.detail.replace(/^his /, "")}`;
    case "class": return `Entered the league in the same year as ${anchorName}`;
    case "country": return `Is from ${answer?.country ?? "the same country"}, like ${anchorName}`;
    default: return `Is ${link.detail}, like ${anchorName}`;
  }
}

const tokensOf = (name: string): string[] => name.toLowerCase().replace(/\([^)]*\)/g, "").split(/[^a-z]+/).filter((t) => t.length >= 4 && !["junior", "senior"].includes(t));
/** True when the sentence about `anchorName` would hand over part of the answer's name (same-surname relatives, for example). */
export const phraseLeaks = (text: string, answer: Player): boolean => {
  const low = text.toLowerCase();
  return tokensOf(answer.name).some((t) => low.includes(t));
};

export const strongestLink = (u: Universe, ai: number, bi: number): Link | null => linksBetween(u, ai, bi)[0] ?? null;
export const hasStrongLink = (u: Universe, ai: number, bi: number): boolean => (strongestLink(u, ai, bi)?.strength ?? 0) >= STRONG_LINK;

const pairHash = (a: number, b: number): number => { let h = 2166136261; for (const ch of `${a}:${b}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

/**
 * The link a round actually uses. Usually the strongest, but when a pair has two strong relationships (teammates and the
 * same college, say) a fixed share of pairs use the second, so chains are not roster sentences every round. Deterministic.
 */
export function primaryLink(u: Universe, ai: number, bi: number): Link | null {
  const strong = linksBetween(u, ai, bi).filter((l) => l.strength >= STRONG_LINK);
  if (strong.length === 0) return null;
  return strong.length > 1 && pairHash(ai, bi) % 100 < 40 ? (strong[1] as Link) : (strong[0] as Link);
}

/** Does player `qi` satisfy relationship `kind` to the anchor? Same rule the clue's qualifying set is built from. */
export function satisfies(u: Universe, anchorIdx: number, kind: LinkKind, qi: number): boolean {
  if (qi === anchorIdx) return false;
  const anchor = u.players[anchorIdx] as Player;
  const q = u.players[qi] as Player;
  if (kind === "teammates") return (u.teammates[anchorIdx]?.get(qi)?.seasons ?? 0) >= STRONG_TEAMMATE_SEASONS;
  if (kind === "college") return anchor.college !== null && q.college === anchor.college && Math.abs(q.debut - anchor.debut) <= 15;
  if (kind === "family") return u.family[anchorIdx]?.has(qi) === true;
  return false;
}

/** Guessable players satisfying `kind` to the anchor: the set a fan reasons over after reading the clue. */
export function qualifierSet(u: Universe, anchorIdx: number, kind: LinkKind): number[] {
  if (kind === "teammates") return [...(u.teammates[anchorIdx]?.keys() ?? [])].filter((j) => (u.players[j] as Player).guessable && satisfies(u, anchorIdx, kind, j));
  const out: number[] = [];
  for (let j = 0; j < u.players.length; j++) if ((u.players[j] as Player).guessable && satisfies(u, anchorIdx, kind, j)) out.push(j);
  return out;
}

/** The size of the qualifying set for the link a round uses (see primaryLink), or null when the pair has no strong link. */
export function qualifierCount(u: Universe, anchorIdx: number, answerIdx: number): { kind: LinkKind; count: number } | null {
  const link = primaryLink(u, anchorIdx, answerIdx);
  if (!link) return null;
  return { kind: link.kind, count: link.kind === "family" ? 1 : qualifierSet(u, anchorIdx, link.kind).length };
}

export { franchiseName };
