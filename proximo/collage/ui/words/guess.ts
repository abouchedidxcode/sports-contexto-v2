import { ZONE_LABEL, type GuessResult } from "@/lib/shared/types";

/** The words of the current game for one guess, all in one place. */
export const whyText = (guess: GuessResult): string => guess.reasons[0]?.text ?? (guess.solved ? "The mystery player" : "No direct link");
export const zoneText = (guess: GuessResult): string => ZONE_LABEL[guess.zone];
/** The short tag beside a guess that also satisfies the clue. */
export const matchTag = (guess: GuessResult): string | null => (!guess.fits || guess.fits.length === 0 ? null : guess.fits.length > 1 ? "Matches both clues" : "Matches clue");
/** The same fact inside an opened line. */
export const fitsLine = (guess: GuessResult): string | null => (!guess.fits || guess.fits.length === 0 ? null : guess.fits.length > 1 ? "Fits both clues" : "Fits the clue");
/** What a screen reader hears when a guess lands. */
export const spokenGuess = (guess: GuessResult): string => `${guess.guessName}: rank ${guess.rank}. ${guess.reasons.map((reason) => reason.text).join(". ")}`;

export type Order = "closest" | "newest";
export const inOrder = (guesses: readonly GuessResult[], order: Order): GuessResult[] => (order === "closest" ? [...guesses].sort((first, second) => first.rank - second.rank) : [...guesses].reverse());
