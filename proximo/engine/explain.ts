import { careerOverlapYears, eraGapYears, score, sharedTags, type Components, type Universe } from "./similarity";
import { franchiseName, teamNamesAcross } from "./franchises";
import { WEIGHTS } from "./weights";

const W_DPOY = WEIGHTS.roleTwin.bothDpoy;
import type { Player } from "./types";

export type ReasonKind =
  | "family" | "teammate" | "franchise" | "college" | "country" | "debutClass" | "accolade" | "style" | "circle" | "era" | "contrast";

export interface Reason {
  kind: ReasonKind;
  text: string;
  points: number;
}

export const span = (years: number[]): string => {
  const s = [...years].sort((a, b) => a - b);
  const runs: string[] = [];
  let start = s[0] as number;
  let prev = start;
  for (const y of [...s.slice(1), Number.POSITIVE_INFINITY]) {
    if (y !== prev + 1) {
      runs.push(`${start}–${String((prev + 1) % 100).padStart(2, "0")}`);
      start = y;
    }
    prev = y;
  }
  return runs.join(", ");
};

/** Franchise-seasons both players spent on the same team (display only; scoring uses the teammate table). */
export function sharedStints(a: Player, b: Player): Map<string, number[]> {
  const bset = new Set(b.stints.map(([s, f]) => `${s}|${f}`));
  const out = new Map<string, number[]>();
  for (const [s, f] of a.stints) {
    if (bset.has(`${s}|${f}`)) out.set(f, [...(out.get(f) ?? []), s]);
  }
  return out;
}

function teammateText(a: Player, b: Player, seasons: number): string {
  const shared = sharedStints(a, b);
  if (shared.size === 0) return `Teammates for ${seasons} season${seasons === 1 ? "" : "s"}`;
  // Franchises only: exact years would hand over the answer's tenure. Names follow the era (Hornets, Bobcats, Pelicans...).
  const parts = [...shared.entries()].slice(0, 2).map(([f, ys]) => teamNamesAcross(f, ys));
  return `Teammates: ${parts.join(" and ")}`;
}

/** Up to `limit` human reasons, strongest first. Never produced for the target itself. */
export function explain(u: Universe, targetIdx: number, guessIdx: number, limit = 3, rank = 0): Reason[] {
  const t = u.players[targetIdx] as Player;
  const g = u.players[guessIdx] as Player;
  const c: Components = score(u, targetIdx, guessIdx);
  const r: Reason[] = [];
  const rel = u.family[targetIdx]?.get(guessIdx);
  if (rel) r.push({ kind: "family", points: c.family, text: rel === "brothers" ? "Brothers" : rel === "father_son" ? "Father and son" : "Related" });
  const e = u.teammates[targetIdx]?.get(guessIdx);
  if (e) r.push({ kind: "teammate", points: c.teammate, text: teammateText(t, g, e.seasons) });
  if (c.franchise > 0) {
    const common = [...(u.franchiseSeasons[targetIdx] as Map<string, number>).keys()].filter((f) => (u.franchiseSeasons[guessIdx] as Map<string, number>).has(f));
    const apart = eraGapYears(t, g) >= 12 ? " (in different eras)" : "";
    r.push({ kind: "franchise", points: c.franchise, text: `Both played for the ${common.slice(0, 2).map(franchiseName).join(" and ")}${apart}` });
  }
  if (c.college > 0) r.push({ kind: "college", points: c.college, text: `Both went to ${g.college}` });
  if (c.country > 0) r.push({ kind: "country", points: c.country, text: `Both from ${g.country}` });
  if (c.debutClass > 0) {
    const same = t.debut === g.debut;
    r.push({ kind: "debutClass", points: c.debutClass, text: same ? `Same rookie class (${t.debut})` : "Rookie classes a year or two apart" });
  }
  if (t.honors.dpoy > 0 && g.honors.dpoy > 0) r.push({ kind: "accolade", points: W_DPOY, text: "Both Defensive Players of the Year" });
  if (c.accolades > 0) {
    const bits: string[] = [];
    if (t.honors.mvp > 0 && g.honors.mvp > 0) bits.push("MVPs");
    if (t.honors.fmvp > 0 && g.honors.fmvp > 0 && bits.length === 0) bits.push("Finals MVPs");
    if (bits.length === 0 && t.honors.champs >= 3 && g.honors.champs >= 3) bits.push("multiple-time champions");
    if (bits.length === 0 && t.honors.hof && g.honors.hof) bits.push("Hall of Famers");
    if (bits.length > 0) r.push({ kind: "accolade", points: c.accolades, text: `Both ${bits[0]}` });
  }
  if (c.tags > 0) r.push({ kind: "style", points: c.tags, text: `Similar role: ${sharedTags(t, g).slice(0, 2).map(tagLabel).join(", ")}` });
  if (c.coTeammates >= 3 && !e) r.push({ kind: "circle", points: c.coTeammates, text: "Shared teammates" });
  const out = r.sort((x, y) => y.points - x.points).slice(0, limit);
  if (out.length === 0 || rank > 150) {
    const contrast = contrastReason(t, g);
    if (contrast && !out.some((x) => ["teammate", "family", "franchise", "college", "country"].includes(x.kind))) out.push({ kind: "contrast", points: 0, text: contrast });
  }
  if (out.length === 0 && c.era >= 10) out.push({ kind: "era", points: c.era, text: "Same era" });
  return out.slice(0, limit);
}

const tagLabel = (t: string): string =>
  ({ defender: "defender", shooter: "shooter", dunker: "high-flyer", "6moy": "sixth man", cultfav: "fan favorite", clutch: "clutch", rolep: "role player" })[t] ?? t;

const GROUP_WORD = { G: "guard", F: "forward", C: "big man" } as const;

/** A negative-space fact for far guesses: what does NOT link this guess to the mystery player. */
function contrastReason(t: Player, g: Player): string | null {
  if (eraGapYears(t, g) >= 14 || careerOverlapYears(t, g) <= 1) {
    const overlap = careerOverlapYears(t, g);
    return overlap === 0 ? "Different eras: their careers never overlapped" : overlap <= 3 ? "Different eras: their careers barely overlap" : "Different generations: they debuted many years apart";
  }
  if (t.group !== g.group) return `Different position: this guess is a ${GROUP_WORD[g.group]}`;
  return "No team, college or country link";
}
