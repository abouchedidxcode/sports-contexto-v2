import { hapticsEnabled } from "@/lib/client/haptics";
import type { Cue, CueOptions, Sound } from "../contract";

/** Milliseconds on, off, on for the moments a hand should feel. Everything else stays still. */
const PATTERNS: Partial<Record<Cue, readonly number[]>> = {
  "ui.pick": [6],
  "paper.slap": [12],
  "paper.slapBig": [22],
  "paper.rip": [8, 24, 8, 22, 12],
  "hint.drop": [14],
  "best": [10, 40, 16],
  "clock.horn": [45],
  "ball.rim": [10],
  "ball.slam": [40, 30, 70],
  "stamp": [16],
  "band.reveal": [20, 50, 20, 50, 60],
};
const LIGHTEST = 0.35;

/** The pattern for a cue at this power, or null when it should not be felt. */
export function patternFor(cue: Cue, options?: CueOptions): number[] | null {
  const pattern = PATTERNS[cue];
  if (!pattern) return null;
  const strength = LIGHTEST + (1 - LIGHTEST) * Math.min(Math.max(options?.power ?? 1, 0), 1);
  return pattern.map((ms, i) => (i % 2 === 0 ? Math.max(3, Math.round(ms * strength)) : ms));
}

/**
 * Lets phones that can (Android) tick along with the sound. Follows the haptics setting of the current site, works with the sound off and never
 * gets in the way of a cue. iPhones only allow a tick inside a tap, so they stay still.
 */
export function withTouch(sound: Sound): Sound {
  return {
    ...sound,
    play: (cue, options) => {
      sound.play(cue, options);
      if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function" || !hapticsEnabled()) return;
      const pattern = patternFor(cue, options);
      if (!pattern) return;
      try { navigator.vibrate(pattern); } catch { /* a missing buzz never matters */ }
    },
  };
}
