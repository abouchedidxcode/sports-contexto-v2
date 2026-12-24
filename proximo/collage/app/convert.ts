import { shotTier } from "@/engine/scoring";
import { ROUND_TITLES } from "@/engine/gauntlet";
import { clockHints, type GauntletState, type RoundState } from "@/lib/client/gauntletState";
import type { SearchItem } from "@/lib/shared/search";
import type { GuessResult } from "@/lib/shared/types";
import type { AnswerView, GuessView, PickView, RoundView } from "../contract";

export type Lookup = ReadonlyMap<string, SearchItem>;

/** How much of the current round the player has already seen on the stage. */
export interface Shown {
  guesses: number;
  hints: number;
  /** The name is uncovered. */
  named: boolean;
  /** The celebration is over and the player card may show. */
  settled: boolean;
}

export function pickOf(id: string, name: string, lookup: Lookup, fallbackTeam = ""): PickView {
  const item = lookup.get(id);
  return { id, name: item?.n ?? name, team: item?.t ?? fallbackTeam, group: item?.g ?? "F" };
}

export function guessViewOf(guesses: readonly GuessResult[], at: number, lookup: Lookup): GuessView {
  const guess = guesses[at] as GuessResult;
  const before = guesses.slice(0, at).map((other) => other.rank);
  return {
    ...pickOf(guess.guessId, guess.guessName, lookup),
    rank: guess.rank,
    zone: guess.zone,
    order: at + 1,
    best: before.every((rank) => rank > guess.rank),
    fits: guess.fits?.length ?? 0,
  };
}

/** The finished player of a round, or null while it is still a mystery. */
export function answerViewOf(round: RoundState | undefined, index: number, lookup: Lookup): AnswerView | null {
  if (!round || round.status === "playing" || !round.answer) return null;
  const solved = round.status === "solved";
  return {
    ...pickOf(round.answer.id, round.answer.name, lookup, round.answer.franchise),
    team: round.answer.franchise,
    round: index,
    how: solved ? "solved" : "passed",
    points: round.points,
    tier: solved ? shotTier(clockHints(round)).label : null,
    foresight: solved ? round.foresight : 0,
    links: round.links,
  };
}

/** Every finished player before round `until` (or all of them), in order. */
export function chainOf(state: GauntletState, lookup: Lookup, until = Number.POSITIVE_INFINITY): AnswerView[] {
  return state.rounds.flatMap((round, i) => {
    const answer = i + 1 < until ? answerViewOf(round, i + 1, lookup) : null;
    return answer ? [answer] : [];
  });
}

export function roundViewOf(state: GauntletState, lookup: Lookup): RoundView {
  const index = Math.min(state.current, ROUND_TITLES.length);
  const round = state.rounds[index - 1] as RoundState;
  const standing = round.guesses.filter((guess) => !guess.solved);
  return {
    index,
    title: ROUND_TITLES[index - 1] as string,
    guesses: standing.map((_, i) => guessViewOf(standing, i, lookup)),
    hints: round.hints,
    links: round.carry?.links ?? [],
    chain: chainOf(state, lookup, index),
    answer: answerViewOf(round, index, lookup),
  };
}

/** The round as the player has seen it. Nothing the stage has not shown yet leaks into the interface. */
export function gateRound(round: RoundState, shown: Shown): RoundState {
  if (shown.named) return round;
  return {
    ...round,
    guesses: round.guesses.filter((guess) => !guess.solved).slice(0, shown.guesses),
    hints: round.hints.slice(0, shown.hints),
    status: "playing",
    answer: null,
    points: 0,
    links: [],
    nextCarry: null,
    foresight: 0,
    early: 0,
  };
}

export function gateState(state: GauntletState, shown: Shown): GauntletState {
  const at = state.current - 1;
  const round = state.rounds[at];
  if (!round || shown.named) return state;
  return { ...state, rounds: state.rounds.map((other, i) => (i === at ? gateRound(round, shown) : other)) };
}
