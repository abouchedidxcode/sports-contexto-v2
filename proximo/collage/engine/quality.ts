import type { Quality } from "../contract";

export interface Level {
  /** What the parts see: how many flying scraps, how fine the shadows, how full the stands. */
  quality: Quality;
  /** Highest pixel ratio. */
  ratio: number;
}

/** From best to cheapest. Neighbours look almost the same, so a step down is hard to notice. */
export const LADDER: readonly Level[] = [
  { quality: "high", ratio: 2 },
  { quality: "high", ratio: 1.75 },
  { quality: "mid", ratio: 1.75 },
  { quality: "mid", ratio: 1.5 },
  { quality: "low", ratio: 1.25 },
  { quality: "low", ratio: 1 },
];

/** A frame later than this was not on time for 60 a second. */
const LATE_MS = 21;
/** Longer than this is a stall (a load, a hidden tab), not a sign of a slow machine. */
const STALL_MS = 180;
const WINDOW_FRAMES = 40;
const BAD_SHARE = 0.18;
const GOOD_SHARE = 0.02;
const BAD_WINDOWS = 2;
const GOOD_WINDOWS = 24;
const SETTLE_WINDOWS = 2;

export interface Governor {
  readonly level: Level;
  readonly index: number;
  /** Feed every full-rate frame. Returns true when the level changed. */
  frame(gapMs: number): boolean;
}

const firstOf = (quality: Quality): number => LADDER.findIndex((level) => level.quality === quality);

/**
 * Steps down after two bad windows in a row and up only after a long clean stretch. A level that was too much once is never tried
 * again, so quality can settle but never swing.
 */
export function createGovernor(wanted: Quality | "auto", weakHint: boolean): Governor {
  let index = wanted === "auto" ? (weakHint ? firstOf("mid") : 0) : firstOf(wanted);
  let best = 0;
  let [frames, late, bad, good, settling] = [0, 0, 0, 0, SETTLE_WINDOWS];
  return {
    get level() { return LADDER[index] as Level; },
    get index() { return index; },
    frame(gapMs) {
      if (wanted !== "auto" || gapMs > STALL_MS) return false;
      frames += 1;
      if (gapMs > LATE_MS) late += 1;
      if (frames < WINDOW_FRAMES) return false;
      const share = late / frames;
      frames = 0;
      late = 0;
      if (settling > 0) { settling -= 1; return false; }
      bad = share > BAD_SHARE ? bad + 1 : 0;
      good = share < GOOD_SHARE ? good + 1 : 0;
      if (bad >= BAD_WINDOWS && index < LADDER.length - 1) {
        best = index + 1;
        index += 1;
      } else if (good >= GOOD_WINDOWS && index > best) index -= 1;
      else return false;
      [bad, good, settling] = [0, 0, SETTLE_WINDOWS];
      return true;
    },
  };
}

/** Phones and small machines start one step lower, so the first seconds are never the slow ones. */
export function looksWeak(): boolean {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (memory !== undefined && memory <= 4) || (navigator.hardwareConcurrency || 8) <= 4;
}

/** Most pixels ever drawn, whatever the screen: a 1440 by 900 window at double density. */
const PIXEL_BUDGET = 1440 * 900 * 4;
export const ratioFor = (level: Level, width: number, height: number, deviceRatio: number): number =>
  Math.max(0.75, Math.min(deviceRatio, level.ratio, Math.sqrt(PIXEL_BUDGET / Math.max(width * height, 1))));
