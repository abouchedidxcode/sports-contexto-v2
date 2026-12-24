import type { GuessResult } from "@/lib/shared/types";
import { FORESIGHT_BONUS } from "@/engine/scoring";

/**
 * The right-hand column of a history row: one short tag instead of a pill on the name line. "Matches clue" when the guess
 * satisfies the round's connection clue; "Foresight" (review only, never live) when a later answer was guessed early.
 */
export function ClueTag({ guess }: { guess: GuessResult }): React.ReactElement | null {
  if (!guess.fits || guess.fits.length === 0) return null;
  return <span className="row-tag is-clue">{guess.fits.length > 1 ? "Matches both clues" : "Matches clue"}</span>;
}

export const ForesightTag = (): React.ReactElement => <span className="row-tag is-foresight">Foresight<b className="num">+{FORESIGHT_BONUS}</b></span>;
