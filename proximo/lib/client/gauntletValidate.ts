import { ROUND_COUNT } from "@/engine/gauntlet";
import { isGuessResult, isHint, parseAnswer, parseCarry } from "./validate";
import { earlyCount, emptyGauntlet, scoreRound, type GauntletState, type RoundState } from "./gauntletState";

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

const proofOf = (x: unknown): string | null => (typeof x === "string" && x.length >= 20 && x.length <= 600 ? x : null);
/** A Foresight credit names the earlier round where this player was guessed; it only counts on a solve. */
const foresightOf = (x: unknown, status: RoundState["status"]): number => (status === "solved" && Number.isInteger(x) && (x as number) >= 1 && (x as number) <= ROUND_COUNT ? (x as number) : 0);

function parseRound(x: unknown): RoundState | null {
  if (!isObj(x) || !Array.isArray(x["guesses"]) || !Array.isArray(x["hints"])) return null;
  if (!["playing", "solved", "passed"].includes(x["status"] as string)) return null;
  if (!(x["guesses"] as unknown[]).every(isGuessResult) || !(x["hints"] as unknown[]).every(isHint)) return null;
  const answer = x["answer"] == null ? null : parseAnswer(x["answer"]);
  if (x["answer"] != null && answer === null) return null;
  const carry = x["carry"] == null ? null : parseCarry(x["carry"]);
  const nextCarry = x["nextCarry"] == null ? null : parseCarry(x["nextCarry"]);
  const status = x["status"] as RoundState["status"];
  if (status !== "playing" && !answer) return null; // a cleared round must carry its reveal, otherwise treat the whole record as unusable
  const round: RoundState = { guesses: x["guesses"] as RoundState["guesses"], hints: x["hints"] as RoundState["hints"], status, answer, points: 0, carry, carryFree: x["carryFree"] === true, links: answer?.links ?? [], nextCarry: nextCarry ?? answer?.next ?? null, proof: proofOf(x["proof"]), nextProof: proofOf(x["nextProof"]), foresight: foresightOf(x["foresight"], status), early: status === "playing" ? 0 : earlyCount(x["early"]) };
  // Points are always derived from the hints, so a save from the v2 scale (400 to 1,000 a player) is rescored on load (D45).
  return { ...round, points: scoreRound(round) };
}

/** Returns a clean saved gauntlet or null. Anything malformed is discarded, never trusted. */
export function parseSavedGauntlet(x: unknown): GauntletState | null {
  if (!isObj(x) || !Array.isArray(x["rounds"]) || typeof x["current"] !== "number") return null;
  const rounds = (x["rounds"] as unknown[]).map(parseRound);
  if (rounds.length === 0 || rounds.length > ROUND_COUNT || rounds.some((r) => r === null)) return null;
  const clean = rounds as RoundState[];
  const current = Math.floor(x["current"] as number);
  const cleared = clean.filter((r) => r.status !== "playing").length;
  if (current < 1 || current > ROUND_COUNT + 1) return null;
  if (current <= ROUND_COUNT && clean.length !== current) return null; // one round entry per reached round
  if (current === ROUND_COUNT + 1 && cleared !== ROUND_COUNT) return null;
  if (clean.slice(0, -1).some((r) => r.status === "playing") && current <= ROUND_COUNT) return null;
  return { rounds: clean, current, ledger: proofOf(x["ledger"]) };
}

export const loadOrEmpty = (raw: unknown): GauntletState => parseSavedGauntlet(raw) ?? emptyGauntlet();
