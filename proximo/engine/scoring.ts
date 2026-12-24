/**
 * Shot-clock scoring (D45). One 24-second shot clock per player; each time it runs out the next hint drops. A player's points come
 * from a fixed menu keyed by how many clock hints were showing at the solve, so every score is a short sum anyone can add up.
 * Seven players, so a night totals 0 to 1,540 and reads like a basketball score x10: 1,000 is the benchmark (D46, scale x10 of D45), clearing it is the feat.
 * Calibrated with engine/eval/v3/clock-sim.ts (docs/V3_DESIGN.md section 12).
 */
export const SHOT_CLOCK_SECONDS = 24;
/** A guess is an offensive rebound: the clock goes back up to 14 when it has run below 14, never down (D48). */
export const SHOT_CLOCK_REBOUND_SECONDS = 14;

export interface ShotTier { hints: number; points: number; label: string; line: string }

/** Points for a solve with 0, 1, 2 or 3 clock hints showing. Every round opens with a free era-and-role clue, so the clock drops at most three hints. A pass scores 0. */
export const SHOT_TIERS: readonly ShotTier[] = [
  { hints: 0, points: 220, label: "SWISH", line: "Before the first clock." },
  { hints: 1, points: 130, label: "BUCKET", line: "One clock, one look." },
  { hints: 2, points: 80, label: "WORKED IT", line: "Two clocks to get there." },
  { hints: 3, points: 40, label: "LATE CLOCK", line: "Found it late in the possession." },
];
export const POINTS_BY_HINTS: readonly number[] = SHOT_TIERS.map((t) => t.points);
export const PLAYER_MAX = POINTS_BY_HINTS[0] as number;
export const ROUND_COUNT_FOR_SCORING = 7;
export const MAX_TOTAL = PLAYER_MAX * ROUND_COUNT_FOR_SCORING;
/** The line a great night clears. Not a cap. */
export const BENCHMARK = 1000;
/**
 * Foresight (D50): solving a player you had already guessed while hunting a player at least FORESIGHT_MIN_AHEAD spots earlier
 * adds a flat bonus. The very next player is excluded: chain neighbours are linked, so it surfaces on its own.
 */
export const FORESIGHT_BONUS = 100;
export const FORESIGHT_MIN_AHEAD = 2;
/** Highest possible night including every reachable Foresight bonus (players 3 to 7). Used to bound analytics input. */
export const MAX_SCORE = MAX_TOTAL + FORESIGHT_BONUS * (ROUND_COUNT_FOR_SCORING - FORESIGHT_MIN_AHEAD);

export type RoundOutcome = "solved" | "passed";

/** The tier for a solve with `clockHints` hints showing (clamped to the last tier). */
export const shotTier = (clockHints: number): ShotTier => SHOT_TIERS[Math.max(0, Math.min(SHOT_TIERS.length - 1, Math.floor(clockHints)))] as ShotTier;

export function roundPoints(outcome: RoundOutcome, clockHints: number): number {
  return outcome === "passed" ? 0 : shotTier(clockHints).points;
}

/** End-of-night bands, shown on every final screen. Highest first. */
export const BANDS: { min: number; name: string }[] = [
  { min: 1200, name: "MVP" },
  { min: 1000, name: "THOUSAND CLUB" },
  { min: 800, name: "ALL-STAR" },
  { min: 600, name: "STARTER" },
  { min: 400, name: "ROTATION" },
  { min: 0, name: "BENCH" },
];
export const bandFor = (total: number): string => (BANDS.find((b) => total >= b.min) as { name: string }).name;

/** Bucket for the spoiler-free share strip: one per clock tier, plus passed. */
export type ShareBucket = "swish" | "bucket" | "worked" | "late" | "passed";
const BUCKETS: ShareBucket[] = ["swish", "bucket", "worked", "late"];
export function shareBucket(outcome: RoundOutcome, clockHints: number): ShareBucket {
  return outcome === "passed" ? "passed" : (BUCKETS[Math.max(0, Math.min(BUCKETS.length - 1, Math.floor(clockHints)))] as ShareBucket);
}
