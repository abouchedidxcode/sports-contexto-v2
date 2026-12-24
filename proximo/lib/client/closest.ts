import type { GuessResult } from "@/lib/shared/types";

export interface ClosestGuess { name: string; rank: number }

/** The lowest-rank (closest) guess so far; the earliest one wins a tie. Null when there are no guesses. */
export function closestGuess(guesses: readonly Pick<GuessResult, "guessName" | "rank">[]): ClosestGuess | null {
  let best: ClosestGuess | null = null;
  for (const guess of guesses) {
    if (best === null || guess.rank < best.rank) best = { name: guess.guessName, rank: guess.rank };
  }
  return best;
}
