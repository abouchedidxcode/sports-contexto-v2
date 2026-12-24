import { ZONES, type AnswerCard, type CarryDTO, type GuessResult, type HintResult, type LinkDTO } from "@/lib/shared/types";
import { emptyStats, type Stats } from "./stats";

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === "string";
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export function isGuessResult(x: unknown): x is GuessResult {
  return isObj(x) && isStr(x["guessId"]) && isStr(x["guessName"]) && isNum(x["rank"]) && isStr(x["zone"]) && (ZONES as string[]).includes(x["zone"] as string)
    && typeof x["solved"] === "boolean" && Array.isArray(x["reasons"]) && (x["reasons"] as unknown[]).every((r) => isObj(r) && isStr(r["text"]) && isStr(r["kind"]));
}
export const isHint = (x: unknown): x is HintResult => isObj(x) && isNum(x["level"]) && isStr(x["label"]) && isStr(x["text"]);
const parseLink = (x: unknown): LinkDTO | null =>
  isObj(x) && isStr(x["kind"]) && isStr(x["text"]) && isNum(x["withRound"]) && isStr(x["withName"]) && isStr(x["withFranchise"]) && x["text"].length < 300
    ? { kind: x["kind"], text: x["text"], withRound: x["withRound"], withName: x["withName"], withFranchise: x["withFranchise"] }
    : null;
const parseLinks = (x: unknown): LinkDTO[] | null => {
  if (x === undefined) return [];
  if (!Array.isArray(x) || x.length > 4) return null;
  const out = x.map(parseLink);
  return out.every((l): l is LinkDTO => l !== null) ? out : null;
};
export function parseCarry(x: unknown): CarryDTO | null {
  if (!isObj(x) || !isNum(x["round"]) || !isStr(x["context"]) || x["context"].length > 300) return null;
  const links = parseLinks(x["links"]);
  return links ? { round: x["round"], context: x["context"], links } : null;
}

/** A saved or received answer card, with chain fields defaulted so older saves still load. Null when malformed. */
export function parseAnswer(x: unknown): AnswerCard | null {
  if (!(isObj(x) && isStr(x["id"]) && isStr(x["name"]) && x["name"].length < 120 && isStr(x["years"]) && Array.isArray(x["teams"]) && (x["teams"] as unknown[]).length <= 40 && (x["teams"] as unknown[]).every(isStr) && isStr(x["note"]) && isStr(x["franchise"]))) return null;
  const links = parseLinks(x["links"]);
  const next = x["next"] === undefined || x["next"] === null ? null : parseCarry(x["next"]);
  if (!links || (x["next"] != null && next === null)) return null;
  return {
    id: x["id"], name: x["name"], years: x["years"], teams: x["teams"] as string[], note: x["note"], franchise: x["franchise"],
    college: isStr(x["college"]) ? x["college"] : null, country: isStr(x["country"]) ? x["country"] : null, links, next,
    ...(isStr(x["now"]) && x["now"].length <= 4 ? { now: x["now"] } : {}),
  };
}
export const isAnswer = (x: unknown): boolean => parseAnswer(x) !== null;

/** D46 renamed HUNDRED CLUB to THOUSAND CLUB; carry the old count over. */
function renameHundredClub(grades: Record<string, number>): Record<string, number> {
  const { "HUNDRED CLUB": old, ...rest } = grades;
  return old ? { ...rest, "THOUSAND CLUB": (rest["THOUSAND CLUB"] ?? 0) + old } : rest;
}

export function parseStats(x: unknown): Stats {
  const base = emptyStats();
  if (!isObj(x)) return base;
  const n = (v: unknown): number => (isNum(v) && v >= 0 ? Math.floor(v) : 0);
  const grades: Record<string, number> = {};
  if (isObj(x["grades"])) for (const [k, v] of Object.entries(x["grades"])) if (k.length < 20) grades[k] = n(v);
  return {
    completed: n(x["completed"]), streak: n(x["streak"]), bestStreak: n(x["bestStreak"]),
    lastCompletedDaily: isNum(x["lastCompletedDaily"]) ? Math.floor(x["lastCompletedDaily"]) : null,
    // Streaks and completions always carry over. Scale 3 is current; scale 2 scores are exactly x10 (D46); older scores are reset (D45).
    ...(x["scale"] === 3 ? { bestScore: n(x["bestScore"]), totalScore: n(x["totalScore"]), scored: n(x["scored"]), grades }
      : x["scale"] === 2 ? { bestScore: n(x["bestScore"]) * 10, totalScore: n(x["totalScore"]) * 10, scored: n(x["scored"]), grades: renameHundredClub(grades) }
      : { bestScore: 0, totalScore: 0, scored: 0, grades: {} }),
  };
}
