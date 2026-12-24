import { signRef, verifyRef } from "@/engine/schedule";
import { ROUND_COUNT } from "@/engine/gauntlet";
import { FORESIGHT_MIN_AHEAD } from "@/engine/scoring";
import type { GauntletRef } from "@/lib/shared/types";
import { progressKey, tokenTtl } from "./progress";

/**
 * Foresight ledger (D50). One digit per round: the round in which that round's answer was first guessed early, or 0.
 * It travels sealed (AES-GCM) and is returned with every guess at the same length, so no response hints that a guess named
 * a later answer. Only a solve reads it back, and by then the answer is on screen.
 */
const EMPTY = "0".repeat(ROUND_COUNT);
const MARKS = new RegExp(`^[0-${ROUND_COUNT}]{${ROUND_COUNT}}$`);

/** Forged, expired or other-gauntlet ledgers read as empty: they can never add a bonus. */
export function readLedger(ref: GauntletRef, ledger: string | undefined, secret: string, today: string, now: Date): string {
  if (!ledger) return EMPTY;
  const claims = verifyRef(ledger, secret, now.getTime());
  const marks = claims?.["m"];
  return claims && claims["t"] === "f" && claims["k"] === progressKey(ref, today) && typeof marks === "string" && MARKS.test(marks) ? marks : EMPTY;
}

export function sealLedger(ref: GauntletRef, marks: string, secret: string, today: string, now: Date): string {
  return signRef({ t: "f", k: progressKey(ref, today), m: marks }, secret, now.getTime(), tokenTtl(ref));
}

/** Records a guess made in `round` that names the answer of a round at least FORESIGHT_MIN_AHEAD later. The first call stands. */
export function markGuess(marks: string, ids: readonly string[], round: number, guessId: string): string {
  const out = marks.split("");
  ids.forEach((id, i) => { if (id === guessId && i + 1 >= round + FORESIGHT_MIN_AHEAD && out[i] === "0") out[i] = String(round); });
  return out.join("");
}

/** The round in which `round`'s answer was called early, or 0. */
export const calledIn = (marks: string, round: number): number => Number(marks[round - 1] ?? "0");

/** How many later answers were guessed during `round`. Told when that round ends (never which ones), so Foresight is clear in the moment. */
export const calledDuring = (marks: string, round: number): number => marks.split("").filter((m) => m === String(round)).length;
