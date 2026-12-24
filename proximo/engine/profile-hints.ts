import type { Player } from "./types";

/** A banded, plain-language clue from Basketball-Reference profile data. Never an exact number. */
export interface ProfileFact { text: string; strength: number; kind: "body" | "draft" | "style" }

/**
 * Draft stories that stand out (undrafted, top-5, lottery) compete with honors, college and country facts (strength 41-52).
 * Style, body and the plain round labels stay below every other fact (strength 16-26) and surface only when nothing else exists.
 */
const S = { undrafted: 52, top5: 51, lottery: 47, style: 26, body: 22, first: 20, second: 18, later: 16 } as const;

/** Minimum career games before per-game averages may make a claim. */
export const MIN_STYLE_GAMES = 300;
/** Lottery wording only applies from the 1985 draft on, when the lottery existed. */
const LOTTERY_FROM = 1985;
const decade = (y: number): string => `${Math.floor(y / 10) * 10}s`;

const feet = (inches: number): string => `${Math.floor(inches / 12)}'${inches % 12}"`;

/** Height in 2-inch bands (80-81 in is 6'8" to 6'10"). Weight in 20-lb bands centred on tens (230 to 250), only when height is also known. */
export function bodyClue(body: NonNullable<Player["body"]>): string | null {
  if (!(body.h >= 60 && body.h <= 96)) return null;
  const lo = Math.floor(body.h / 2) * 2;
  if (body.w === null || !(body.w >= 120 && body.w <= 400)) return `Listed between ${feet(lo)} and ${feet(lo + 2)}.`;
  const wLo = Math.floor((body.w - 10) / 20) * 20 + 10;
  return `Listed around ${feet(lo + 1)} and ${wLo} to ${wLo + 20} lbs.`;
}

/** The pick label, plus the draft decade only when it adds information beyond the era hint (it differs from the debut decade, or the debut is clipped at 1970). */
export function draftClue(p: Player, draft: NonNullable<Player["draft"]>): { text: string; strength: number } | null {
  if (draft.r === "U") return { text: "Went undrafted.", strength: S.undrafted };
  if (!(draft.r >= 1)) return null;
  const adds = draft.y !== null && (p.debut === 1970 || decade(draft.y) !== decade(p.debut));
  const when = adds && draft.y !== null ? `, drafted in the ${decade(draft.y)}` : "";
  if (draft.r === 1) {
    if (draft.p !== null && draft.p >= 1 && draft.p <= 5) return { text: `A top-5 pick${when}.`, strength: S.top5 };
    if (draft.p !== null && draft.p >= 1 && draft.p <= 14 && draft.y !== null && draft.y >= LOTTERY_FROM) return { text: `A lottery pick${when}.`, strength: S.lottery };
    return { text: `A first-round draft pick${when}.`, strength: S.first };
  }
  if (draft.r === 2) return { text: `A second-round pick${when}.`, strength: S.second };
  return { text: `A later-round draft pick${when}.`, strength: S.later };
}

/**
 * Style descriptor from career per-game averages, first match wins. Requires games >= MIN_STYLE_GAMES.
 * ppg >= 20: scorer. apg >= 6.5: playmaker. rpg >= 9: rebounder. ppg >= 15: 15-point scorer.
 */
export function styleClue(avg: NonNullable<Player["avg"]>): string | null {
  if (avg.g < MIN_STYLE_GAMES) return null;
  if (avg.pts >= 20) return "A career 20-point scorer.";
  if (avg.ast >= 6.5) return "A pass-first playmaker by the numbers.";
  if (avg.reb >= 9) return "A high-volume rebounder by the numbers.";
  if (avg.pts >= 15) return "A career 15-point scorer.";
  return null;
}

/** Every profile clue available for the player, strongest first. Empty when the player has no profile data. */
export function profileFacts(p: Player): ProfileFact[] {
  const facts: ProfileFact[] = [];
  if (p.draft) {
    const d = draftClue(p, p.draft);
    if (d) facts.push({ kind: "draft", ...d });
  }
  if (p.avg) {
    const text = styleClue(p.avg);
    if (text) facts.push({ kind: "style", strength: S.style, text });
  }
  if (p.body) {
    const text = bodyClue(p.body);
    if (text) facts.push({ kind: "body", strength: S.body, text });
  }
  return facts;
}
