/**
 * v2 (Phase 2/3) scoring, kept for the evaluation simulations only. The game scores with engine/scoring.ts (shot-clock menu, D45).
 * Gauntlet scoring. Unlimited guesses, so efficiency decays smoothly to a floor: no early mistake ruins a run, and a
 * player can always finish. Points stay small, whole and explainable ("+720").
 */
export const ROUND_BASE = [400, 500, 600, 700, 800, 900, 1000] as const;
export const MAX_TOTAL = ROUND_BASE.reduce((a, b) => a + b, 0);
export const EFFICIENCY = { perExtraGuess: 0.04, perPaidHint: 0.12, floor: 0.25 } as const;

export type RoundOutcome = "solved" | "passed";

export function efficiency(guesses: number, paidHints: number): number {
  const raw = 1 - EFFICIENCY.perExtraGuess * Math.max(0, guesses - 1) - EFFICIENCY.perPaidHint * paidHints;
  return Math.max(EFFICIENCY.floor, Math.min(1, raw));
}

export function roundPoints(round: number, outcome: RoundOutcome, guesses: number, paidHints: number): number {
  if (outcome === "passed") return 0;
  const base = ROUND_BASE[round - 1] ?? 0;
  return Math.round((base * efficiency(guesses, paidHints)) / 10) * 10;
}

/** Points one more paid hint would cost right now: the drop in the round's score if it were solved with the next guess. Respects the floor. */
export function hintCost(round: number, guesses: number, paidHints: number): number {
  const next = Math.max(1, guesses + 1);
  return roundPoints(round, "solved", next, paidHints) - roundPoints(round, "solved", next, paidHints + 1);
}

export const GRADES: { min: number; name: string }[] = [
  { min: 4100, name: "HALL OF FAME" },
  { min: 3600, name: "LEGEND" },
  { min: 3300, name: "ALL-NBA" },
  { min: 2500, name: "ALL-STAR" },
  { min: 1500, name: "STARTER" },
  { min: 0, name: "ROOKIE" },
];
export const gradeFor = (total: number): string => (GRADES.find((g) => total >= g.min) as { name: string }).name;

/** Efficiency bucket for the spoiler-free share strip: perfect / clean / steady / long / passed. */
export function shareBucket(outcome: RoundOutcome, guesses: number, paidHints: number): "perfect" | "clean" | "steady" | "long" | "passed" {
  if (outcome === "passed") return "passed";
  if (guesses === 1 && paidHints === 0) return "perfect";
  const e = efficiency(guesses, paidHints);
  return e >= 0.8 ? "clean" : e >= 0.5 ? "steady" : "long";
}
