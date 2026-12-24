import type { Universe } from "./similarity";
import { teamNamesAcross } from "./franchises";
import { profileFacts } from "./profile-hints";
import type { Player } from "./types";

export interface Hint {
  level: number;
  label: string;
  text: string;
  /** server-side quality flag: the clue is distinctive, not filler */
  strong: boolean;
}

const decade = (y: number): string => `${Math.floor(y / 10) * 10}s`;
const groupWord = { G: "guard", F: "forward", C: "center" } as const;
const nameTokens = (name: string): string[] =>
  name.toLowerCase().replace(/\([^)]*\)/g, "").split(/[^a-z]+/).filter((t) => t.length >= 4 && !["junior", "senior"].includes(t));
const leaks = (answer: Player, text: string): boolean => {
  const low = text.toLowerCase();
  return nameTokens(answer.name).some((t) => low.includes(t));
};

interface Fact { text: string; strength: number; kind: "mvp" | "title" | "dpoy" | "allstar" | "teammate" | "teammateAlt" | "family" | "college" | "country" | "hof" | "body" | "draft" | "style" }

/** Teams in the order the player played for them, named as they were called at the time. Adjacent repeats collapse (CHA then NOP both read "Hornets"). */
export function careerPath(p: Player): string {
  const seen: { id: string; seasons: number[] }[] = [];
  for (const [season, fr] of p.stints) {
    if (fr.startsWith("ABA-")) continue;
    const entry = seen.find((s) => s.id === fr);
    if (entry) entry.seasons.push(season);
    else seen.push({ id: fr, seasons: [season] });
  }
  const names = seen.map((s) => teamNamesAcross(s.id, s.seasons)).filter((name, i, all) => i === 0 || name !== all[i - 1]);
  if (names.length === 0) return "A short NBA career.";
  const prefix = p.debut === 1970 ? "Career path since 1970" : "Career path";
  if (names.length === 1) return p.debut === 1970 ? `Spent his NBA years from 1970 with the ${names[0]}.` : `One-franchise career: ${names[0]}.`;
  if (names.length <= 6) return `${prefix}: ${names.join(" → ")}.`;
  return `${prefix}: ${names.slice(0, 3).join(" → ")} → … → ${names[names.length - 1]} (${names.length} teams).`;
}

/** A fact this strong can carry the signature clue on its own. */
const STRONG_FACT = 45;
const VAGUE_RELATIVE = "another NBA player";
/** Describes a relative without naming them, for families that share a surname with the answer. */
const relativeDescriptor = (q: Player): string =>
  q.honors.known && q.honors.mvp > 0 ? "a former NBA MVP"
  : q.honors.known && q.honors.allStar > 1 ? "a multiple-time All-Star"
  : q.honors.known && q.honors.champs > 0 ? "an NBA champion"
  : VAGUE_RELATIVE;

/**
 * Every verifiable fact about the answer that can serve as a "signature" clue, strongest first. Sourced or editorial only.
 * `avoid` holds players who must not be named (the other players of the same chain); a relative in it is described, not named.
 */
export function signatureFacts(u: Universe, idx: number, avoid: ReadonlySet<number> = new Set()): Fact[] {
  const p = u.players[idx] as Player;
  const facts: Fact[] = [];
  const h = p.honors;
  if (h.known) {
    if (h.mvp > 0) facts.push({ kind: "mvp", strength: 100, text: h.mvp === 1 ? "Won the NBA MVP award." : "Won the NBA MVP award more than once." });
    if (h.champs > 0) facts.push({ kind: "title", strength: 60 + Math.min(h.champs, 6) * 4, text: h.champs === 1 ? "Won an NBA championship as a player." : "Won multiple NBA championships as a player." });
    if (h.dpoy > 0) facts.push({ kind: "dpoy", strength: 85, text: "Won Defensive Player of the Year." });
    // All-Star counts are editorial and approximate (NBA plus ABA), so the clue states only "multiple times", and a single selection is not stated at all.
    if (h.allStar > 1) facts.push({ kind: "allstar", strength: 40 + Math.min(h.allStar, 10) * 3, text: "Named an All-Star multiple times." });
    if (h.hof) facts.push({ kind: "hof", strength: 55, text: "Member of the Basketball Hall of Fame." });
  }
  let best: { name: string; seasons: number; stature: number } | null = null;
  for (const [j, e] of u.teammates[idx] ?? []) {
    if (avoid.has(j)) continue;
    const q = u.players[j] as Player;
    if (e.seasons >= 3 && q.stature >= 50 && (!best || q.stature * 10 + e.seasons > best.stature * 10 + best.seasons)) best = { name: q.name, seasons: e.seasons, stature: q.stature };
  }
  if (best) facts.push({ kind: "teammate", strength: 30 + Math.min(best.stature, 100) / 5, text: `Spent ${best.seasons} seasons as a teammate of ${best.name}.` });
  for (const [j, rel] of u.family[idx] ?? []) {
    const q = u.players[j] as Player;
    const word = rel === "brothers" ? "brother of" : rel === "father_son" ? (q.debut < p.debut ? "son of" : "father of") : "related to";
    const lead = `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
    const named = `${lead} ${q.name}.`;
    const descriptor = leaks(p, named) || avoid.has(j) ? relativeDescriptor(q) : null;
    // "Father of another NBA player" tells a fan almost nothing, so it only appears when there is no better fact.
    facts.push({ kind: "family", strength: descriptor === VAGUE_RELATIVE ? 28 : 90, text: descriptor ? `${lead} ${descriptor}.` : named });
    break;
  }
  if (p.college) facts.push({ kind: "college", strength: 45, text: `Played college basketball at ${p.college}.` });
  if (p.country && p.country !== "USA") facts.push({ kind: "country", strength: 48, text: `From outside the United States: ${p.country === "UK" ? "the UK" : p.country}.` });
  facts.push(...profileFacts(p));
  const usable = facts.filter((f) => !leaks(p, f.text));
  const hasStrong = usable.some((f) => f.strength >= STRONG_FACT);
  if (!hasStrong || new Set(usable.map((f) => f.kind)).size < 2) {
    // Just under any strong fact of his own; it leads only when he has none.
    usable.push(...familiarTeammates(u, idx, avoid, hasStrong ? STRONG_FACT - 1 : STRONG_FACT, best?.name).filter((f) => !leaks(p, f.text)));
  }
  return usable.sort((a, b) => b.strength - a.strength);
}

/**
 * Backup clues for a player with too few facts of his own (no All-Star, title or college on file): the two best-known
 * teammates he spent at least two seasons with. Without these, names like Jamal Crawford could never be an answer.
 */
function familiarTeammates(u: Universe, idx: number, avoid: ReadonlySet<number>, strength: number, alreadyNamed?: string): Fact[] {
  const known = (q: Player): number => Math.max(q.pop ?? 0, q.stature);
  return [...(u.teammates[idx] ?? [])]
    .map(([j, edge]) => ({ j, seasons: edge.seasons, mate: u.players[j] as Player }))
    .filter(({ j, seasons, mate }) => seasons >= 2 && mate.tier > 0 && !avoid.has(j) && mate.name !== alreadyNamed)
    .sort((a, b) => known(b.mate) + b.seasons * 3 - known(a.mate) - a.seasons * 3 || (a.mate.id < b.mate.id ? -1 : 1))
    .slice(0, 2)
    .map(({ seasons, mate }, i): Fact => ({ kind: i === 0 && !alreadyNamed ? "teammate" : "teammateAlt", strength: strength - i, text: `Spent ${seasons} seasons as a teammate of ${mate.name}.` }));
}

const positionWord = { PG: "point guard", SG: "shooting guard", SF: "small forward", PF: "power forward", C: "center" } as const;

/** Third of a decade: "early 1990s" (0-3), "mid 1990s" (4-6), "late 1990s" (7-9). */
const period = (y: number): string => {
  const digit = y % 10;
  return `${digit <= 3 ? "early" : digit <= 6 ? "mid" : "late"} ${decade(y)}`;
};

/** The precise position(s) when the pack has them (up to two), otherwise the broad guard, forward or center group. */
const roleWord = (p: Player, precise: boolean): string => {
  const exact = precise ? p.positions.flatMap((pos) => (pos in positionWord ? [positionWord[pos as keyof typeof positionWord]] : [])).slice(0, 2) : [];
  return exact.length > 0 ? exact.join(" and ") : groupWord[p.group];
};

/** Decades in the short form a fan would write ("'80s"), so the era line stays one quick read. */
const shortDecades = (text: string): string => text.replace(/\b\d\d(\d0)s\b/g, "'$1s");
const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * "Shooting guard. Debuted in the early '80s, played into the late '90s." `precise` adds the third-of-a-decade and exact
 * position; the coarse form is the fallback when those words would echo the answer's name (an "Earl" in "early").
 */
const eraText = (p: Player, precise: boolean): string => {
  const role = capitalise(roleWord(p, precise));
  const when = (y: number): string => shortDecades(precise ? period(y) : decade(y));
  const start = p.debut === 1970 ? "Career began in or before 1970" : `Debuted in the ${when(p.debut)}`;
  if (p.active) return `${role}. ${start}, played as recently as 2025-26.`;
  if (when(p.debut) === when(p.last) && p.debut !== 1970) return `${role}. ${start}, ${precise ? "retired within a few years" : "played his last season the same decade"}.`;
  return `${role}. ${start}, played into the ${when(p.last)}.`;
};

const safeEraText = (p: Player): string => {
  const precise = eraText(p, true);
  return leaks(p, precise) ? eraText(p, false) : precise;
};

/** Four hints, broad to specific. Verified data only; none may contain part of the answer's name. */
export function buildHints(u: Universe, targetIdx: number, avoid: ReadonlySet<number> = new Set()): Hint[] {
  const p = u.players[targetIdx] as Player;
  const facts = signatureFacts(u, targetIdx, avoid);
  const seasons = new Set(p.stints.map((s) => s[0])).size;
  const hints: Hint[] = [];
  hints.push({
    level: 1, label: "Era & Position", strong: true,
    text: safeEraText(p),
  });
  const path = careerPath(p);
  hints.push({ level: 2, label: "Career Path", strong: seasons >= 3, text: leaks(p, path) ? `Played ${seasons} NBA seasons.` : path });

  const sig = facts[0];
  hints.push(sig
    ? { level: 3, label: "Signature", strong: sig.strength >= STRONG_FACT, text: sig.text }
    : { level: 3, label: "Signature", strong: false, text: `Appeared in ${seasons} NBA season${seasons === 1 ? "" : "s"}.` });

  const initials = p.name.replace(/\([^)]*\)/g, "").trim().split(/\s+/).map((w) => (/^([A-Za-z]\.){2,}$/.test(w) ? w : `${w[0] ?? ""}.`)).join(" ");
  const second = facts.find((f) => f !== sig && f.kind !== sig?.kind);
  hints.push({ level: 4, label: "Identifier", strong: Boolean(second), text: second ? `Initials ${initials} ${second.text}` : `Initials ${initials}` });
  return hints;
}
