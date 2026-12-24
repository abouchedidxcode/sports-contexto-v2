import { bandFor, FORESIGHT_BONUS, roundPoints, shotTier } from "@/engine/scoring";
import { ROUND_COUNT } from "@/engine/gauntlet";
import { HINT_COUNT, HINT_LABELS } from "@/lib/shared/config";
import type { AnswerCard, CarryDTO, GuessResult, HintResult, LinkDTO } from "@/lib/shared/types";

export type RoundStatus = "playing" | "solved" | "passed";
export interface RoundState {
  guesses: GuessResult[];
  /** revealed hints, including the free era-and-position line round 1 starts with; the rest arrive from the shot clock (D45) */
  hints: HintResult[];
  status: RoundStatus;
  answer: AnswerCard | null;
  points: number;
  /** the starting clue (connections to solved players plus era and role); null until fetched */
  carry: CarryDTO | null;
  /** true when hint 1 (era and role) came with the carryover and is free */
  carryFree: boolean;
  /** how this player connects to earlier players, filled in when the round ends */
  links: LinkDTO[];
  /** the next round's starting clue, delivered with this round's answer */
  nextCarry: CarryDTO | null;
  /** sealed proof from the server that this round is open; null for round 1 */
  proof: string | null;
  /** proof that opens the next round, delivered when this round is solved or passed */
  nextProof: string | null;
  /** Foresight (D50): the earlier round in which this player was already guessed; pays +100 on the solve; 0 for none */
  foresight: number;
  /** Foresight heads-up (D50): how many of this round's guesses turn out to be later players (never which); no points */
  early: number;
}
export interface GauntletState {
  rounds: RoundState[];
  /** 1-based round currently being played; ROUND_COUNT + 1 once the gauntlet is complete */
  current: number;
  /** sealed Foresight ledger from the last guess; sent back with the next one (D50) */
  ledger: string | null;
}

export const emptyRound = (proof: string | null = null): RoundState => ({ guesses: [], hints: [], status: "playing", answer: null, points: 0, carry: null, carryFree: false, links: [], nextCarry: null, proof, nextProof: null, foresight: 0, early: 0 });
export const emptyGauntlet = (): GauntletState => ({ rounds: [emptyRound()], current: 1, ledger: null });

export const isComplete = (s: GauntletState): boolean => s.current > ROUND_COUNT;
export const currentRound = (s: GauntletState): RoundState | null => (isComplete(s) ? null : (s.rounds[s.current - 1] as RoundState));
/** Hints the shot clock has dropped (or the player asked for early). The free era-and-position line on round 1 does not count. */
export const clockHints = (r: RoundState): number => Math.max(0, r.hints.length - (r.carryFree ? 1 : 0));
export const totalPoints = (s: GauntletState): number => s.rounds.reduce((sum, r) => sum + r.points, 0);
/** A round's points: the clock tier for a solve plus +100 if this player was guessed earlier (Foresight); a pass scores 0. Always derived. */
export const scoreRound = (r: RoundState): number => (r.status === "solved" ? roundPoints("solved", clockHints(r)) + (r.foresight > 0 ? FORESIGHT_BONUS : 0) : 0);
export const foresightCount = (s: GauntletState): number => s.rounds.filter((r) => r.status === "solved" && r.foresight > 0).length;
/** At most five later players can be called in one round (players 3 to 7 from player 1). */
export const earlyCount = (x: unknown): number => (Number.isInteger(x) && (x as number) > 0 && (x as number) <= ROUND_COUNT - 2 ? (x as number) : 0);
export const band = (s: GauntletState): string => bandFor(totalPoints(s));
export const clearedCount = (s: GauntletState): number => s.rounds.filter((r) => r.status !== "playing").length;

export const nextHintLevel = (r: RoundState): number | null => (r.hints.length >= HINT_COUNT ? null : r.hints.length + 1);

const replaceCurrent = (s: GauntletState, next: RoundState): GauntletState => {
  const rounds = [...s.rounds];
  rounds[s.current - 1] = next;
  return { ...s, rounds };
};

export function applyGuess(s: GauntletState, res: GuessResult): GauntletState {
  const r = currentRound(s);
  if (!r || r.status !== "playing" || r.guesses.some((g) => g.guessId === res.guessId)) return s;
  const { ledger: sealed, foresight, early, ...shown } = res;
  const withLedger: GauntletState = { ...s, ledger: sealed ?? s.ledger };
  const guesses = [...r.guesses, shown];
  if (!res.solved) return replaceCurrent(withLedger, { ...r, guesses });
  const called = typeof foresight === "number" && foresight > 0 && foresight < s.current ? foresight : 0;
  const next: RoundState = { ...r, guesses, status: "solved", answer: res.answer ?? null, points: 0, links: res.answer?.links ?? [], nextCarry: res.answer?.next ?? null, nextProof: res.proof ?? null, foresight: called, early: earlyCount(early) };
  return replaceCurrent(withLedger, { ...next, points: scoreRound(next) });
}

/** Adds a hint dropped by the shot clock (or asked for early). Each one moves the player down one scoring tier. */
export function applyHint(s: GauntletState, hint: HintResult): GauntletState {
  const r = currentRound(s);
  if (!r || r.status !== "playing" || r.hints.some((h) => h.level === hint.level)) return s;
  return replaceCurrent(s, { ...r, hints: [...r.hints, hint] });
}

/** Passing reveals the answer, scores nothing and moves on. It is never a game over. */
export function applyPass(s: GauntletState, answer: AnswerCard, proof: string | null = null, early = 0): GauntletState {
  const r = currentRound(s);
  if (!r || r.status !== "playing") return s;
  const passed: RoundState = { ...r, status: "passed", answer, points: 0, links: answer.links, nextCarry: answer.next, nextProof: proof, early: earlyCount(early) };
  return replaceCurrent(s, { ...passed, points: scoreRound(passed) });
}

/** Moves to the next round after the current one is cleared. */
export function advance(s: GauntletState): GauntletState {
  const r = currentRound(s);
  if (!r || r.status === "playing") return s;
  const current = s.current + 1;
  return current > ROUND_COUNT ? { ...s, current } : { ...s, rounds: [...s.rounds, seedRound(r.nextCarry, r.nextProof)], current };
}

/** Starts a round with its carryover clue in place; the era-and-position line becomes the free hint 1 (merged with the link from round 2 on). */
export function seedRound(carry: CarryDTO | null, proof: string | null = null): RoundState {
  const round = emptyRound(proof);
  return carry ? applyCarry(round, carry) : round;
}

export function applyCarry(r: RoundState, carry: CarryDTO): RoundState {
  if (r.carry || r.status !== "playing" || r.hints.length > 0) return r.carry ? r : { ...r, carry };
  const hint: HintResult = { level: 1, label: HINT_LABELS[0], text: carry.context };
  return { ...r, carry, carryFree: carry.context.length > 0, hints: carry.context ? [hint] : [] };
}

/** Puts a fetched carry on the current round when it has none yet (round 1, or a save from before carryovers). */
export function withCarry(s: GauntletState, carry: CarryDTO): GauntletState {
  const r = currentRound(s);
  if (!r || r.carry || carry.round !== s.current) return s;
  return replaceCurrent(s, applyCarry(r, carry));
}

/** Spoiler-free "why is this score what it is" line for the round-clear screen: the tier and how it was reached. */
export function breakdown(r: RoundState): string {
  if (r.status === "passed") return "Passed: 0 points";
  const hints = clockHints(r);
  const tier = shotTier(hints);
  return `${tier.label} · ${hints === 0 ? "no hints" : `${hints} hint${hints === 1 ? "" : "s"}`} · ${r.guesses.length} guess${r.guesses.length === 1 ? "" : "es"}`;
}
