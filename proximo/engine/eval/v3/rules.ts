/**
 * Proximo v3 scoring rules (proposal, not wired into the game). Pure functions shared by the v3 simulation and its tests.
 * See docs/V3_DESIGN.md. Every number here is a calibration target, set from engine/eval/v3/sim.ts output.
 */
import { ROUND_BASE, roundPoints } from "../v2-scoring";

export type ClockMode = "college" | "pro" | "expert";
export const CLOCK_SECONDS: Record<ClockMode, number> = { college: 35, pro: 24, expert: 14 };
export const MODE_MULTIPLIER: Record<ClockMode, number> = { college: 1, pro: 1.1, expert: 1.25 };

/** A fit tier by fame rank among all guessable players (1 = most famous). The first tier whose ceiling covers the rank applies. */
export interface FitTier { name: string; maxFameRank: number; points: number }

export interface V3Config {
  fitTiers: FitTier[];
  /** Scoring fits per game; later fits still return a rank and the FITS badge but earn nothing. */
  fitCap: number;
  calledShotBonus: number;
  /** A guess only qualifies as a Called Shot when it ranked this close or closer in its own game. */
  calledShotMaxRank: number;
  calledShotDailyCap: number;
  /** How many games ahead the named player must be. 2 skips the very next game, whose answer is linked to this one by construction. */
  calledShotMinAhead: number;
  /** Consecutive guesses that each beat the best rank so far: HEATING UP at streak - 1, ON FIRE at streak. */
  heatStreak: number;
  heatMultiplier: number;
  moneyBallMultiplier: number;
  /** Guesses allowed for a game to count as a win, per game (index 0 = Game 1). */
  par: number[];
  /** Each paid hint counts as this many guesses against par (hints still cost points as today). */
  parGuessesPerHint: number;
  /** Whether a shot-clock expiry counts as a used guess (efficiency and par), or only resets heat. */
  expiryCostsGuess: boolean;
  modeMultiplier: Record<ClockMode, number>;
}

export const DEFAULT_CONFIG: V3Config = {
  fitTiers: [
    { name: "ASSIST", maxFameRank: 150, points: 10 },
    { name: "ROLE PLAYER", maxFameRank: 500, points: 20 },
    { name: "DEEP BENCH", maxFameRank: 1200, points: 40 },
    { name: "DEEP BENCH", maxFameRank: Infinity, points: 60 },
  ],
  fitCap: 5,
  calledShotBonus: 250,
  calledShotMaxRank: 120,
  calledShotDailyCap: 1,
  calledShotMinAhead: 2,
  heatStreak: 3,
  heatMultiplier: 1.25,
  moneyBallMultiplier: 2,
  par: [8, 10, 12, 14, 16, 18, 20],
  parGuessesPerHint: 3,
  expiryCostsGuess: true,
  modeMultiplier: MODE_MULTIPLIER,
};

const round10 = (x: number): number => Math.round(x / 10) * 10;

export function fitTier(fameRank: number, cfg: V3Config = DEFAULT_CONFIG): FitTier {
  return cfg.fitTiers.find((t) => fameRank <= t.maxFameRank) ?? (cfg.fitTiers[cfg.fitTiers.length - 1] as FitTier);
}

/** Points for the fits of one game, in guess order. Only the first `fitCap` fits score. */
export function fitPoints(fameRanks: readonly number[], cfg: V3Config = DEFAULT_CONFIG): number {
  return fameRanks.slice(0, cfg.fitCap).reduce((sum, r) => sum + fitTier(r, cfg).points, 0);
}

export interface MakeContext { mode: ClockMode; onFire: boolean; cfg?: V3Config }

/** Points for solving `round` (1-based): today's base x efficiency, then mode, heat and Money Ball (Game 7) multipliers. */
export function makePoints(round: number, guesses: number, paidHints: number, ctx: MakeContext): number {
  const cfg = ctx.cfg ?? DEFAULT_CONFIG;
  const core = roundPoints(round, "solved", guesses, paidHints);
  const heat = ctx.onFire ? cfg.heatMultiplier : 1;
  const money = round === ROUND_BASE.length ? cfg.moneyBallMultiplier : 1;
  return round10(core * cfg.modeMultiplier[ctx.mode] * heat * money);
}

/** A game credited by an earlier Called Shot: a one-guess make (no heat) plus the bonus. */
export function calledShotPoints(round: number, mode: ClockMode, cfg: V3Config = DEFAULT_CONFIG): number {
  return makePoints(round, 1, 0, { mode, onFire: false, cfg }) + cfg.calledShotBonus;
}

/** Heat streak after a guess or a shot-clock expiry (an expiry also counts as a used guess when `expiryCostsGuess`). */
export function nextStreak(streak: number, event: "improved" | "flat" | "expired"): number {
  return event === "improved" ? streak + 1 : 0;
}
export const isOnFire = (streak: number, cfg: V3Config = DEFAULT_CONFIG): boolean => streak >= cfg.heatStreak;
export const isHeatingUp = (streak: number, cfg: V3Config = DEFAULT_CONFIG): boolean => streak === cfg.heatStreak - 1;

export type GameOutcome = { kind: "made"; guesses: number; paidHints: number } | { kind: "called" } | { kind: "passed" };

/** A win is a Called Shot or a make within par. A make over par still scores; it just does not add a win. */
export function isWin(round: number, outcome: GameOutcome, cfg: V3Config = DEFAULT_CONFIG): boolean {
  if (outcome.kind === "called") return true;
  if (outcome.kind === "passed") return false;
  return outcome.guesses + outcome.paidHints * cfg.parGuessesPerHint <= (cfg.par[round - 1] ?? Infinity);
}

export const RECORD_NAMES = ["ROOKIE SEASON", "REBUILDING", "GRINDER", "EVEN FIGHT", "WINNING RECORD", "CONTENDER", "DOMINANT", "UNDEFEATED"] as const;
/** Headline for a night's record, keyed by wins (0 to 7). Never framed as a loss. */
export const recordName = (wins: number): string => RECORD_NAMES[Math.max(0, Math.min(7, wins))] as string;
