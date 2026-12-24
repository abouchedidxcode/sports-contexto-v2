import { foresightBeats } from "@/components/arcade/ForesightStrip";
import { FORESIGHT_BONUS, shotTier } from "@/engine/scoring";
import { clockHints, type RoundState } from "@/lib/client/gauntletState";
import type { AnswerCard } from "@/lib/shared/types";

/** The words of the current game's player card, all in one place. */
export const guessCount = (count: number): string => `${count} guess${count === 1 ? "" : "es"}`;
/** "SWISH · 3 guesses", or "Passed". */
export const howText = (round: RoundState): string => (round.status === "solved" ? `${shotTier(clockHints(round)).label} · ${guessCount(round.guesses.length)}` : "Passed");
/** The line that goes with the points, or with a pass. */
export const paceText = (round: RoundState): string => (round.status === "solved" ? shotTier(clockHints(round)).line : "Passing earns 0 points. Keep going.");
export const careerText = (answer: AnswerCard): string => `${answer.years ? `${answer.years} · ` : ""}${answer.teams.join(", ")}`;

/** Earlier players this one hangs together with, each named once. */
export const linkedPlayers = (round: RoundState): { name: string; round: number }[] =>
  round.links.filter((link, i) => round.links.findIndex((other) => other.withName === link.withName) === i).map((link) => ({ name: link.withName, round: link.withRound }));

/** Foresight in the current game's words: the payoff first, then the heads-up. */
/** The hard space keeps the last word from standing alone on a line. */
export const foresightLines = (round: RoundState): { bonus: string; line: string }[] => foresightBeats(round).map((beat) => (beat.kind === "payoff"
  ? { bonus: ` +${FORESIGHT_BONUS}`, line: `You called this one back on player\u00a0${beat.from}.` }
  : { bonus: "", line: beat.count > 1 ? `${beat.count} of your guesses appear later\u00a0on.` : "One of your guesses appears later\u00a0on." }));

/** Guesses of a finished round that later turned out to be somebody's answer. */
export const calledIn = (rounds: readonly RoundState[], index: number): string[] => rounds.flatMap((round) => (round.status === "solved" && round.foresight === index && round.answer ? [round.answer.id] : []));
