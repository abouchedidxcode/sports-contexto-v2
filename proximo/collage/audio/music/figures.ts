import { gainOf } from "../engine/desk";
import type { Band } from "./band";
import type { Harmony } from "./conductor";
import { fold } from "./score";

/** What the band says when something was won. Always in the key and on the chord of this moment, so it belongs to the tune. */
export const FIGURES = ["land.far", "land.mid", "land.close", "best", "foresight", "count.end", "band.reveal"] as const;
export type Figure = (typeof FIGURES)[number];

/** A little behind the slap they answer, so the paper is heard first. */
const AFTER = 0.045;

export function playFigure(band: Band, figure: Figure, { key, chord }: Harmony, at: number, power: number): void {
  const tones = chord.colours;
  /** Step 0 is the lowest chord note, 4 is the same one an octave up. */
  const tone = (step: number, low: number): number => {
    const size = tones.length;
    const wrapped = ((step % size) + size) % size;
    return low + (tones[wrapped] ?? 0) + key + 12 * Math.floor(step / size);
  };
  const root = fold((chord.chop[0] ?? 48) + key, 28, 42);
  const soft = 0.35 + power * 0.65;

  switch (figure) {
    case "land.far": {
      /* A shrug of the turntable and two low steps down. Funny, never a no. */
      band.hit("scratch", at + AFTER + 0.03, 0.12 + power * 0.5, 4);
      band.note("bass", tone(2, 36), at + AFTER + 0.16, 0.4 + power * 0.4, 0.12);
      band.note("bass", tone(0, 36), at + AFTER + 0.3, 0.45 + power * 0.4, 0.24);
      return;
    }
    case "land.mid": {
      const lift = power > 0.4 ? 2 : 1;
      band.note("guitar", tone(lift, 60), at + AFTER, soft, 0.12, true);
      band.note("guitar", tone(lift + 2, 60), at + AFTER + 0.11, soft, 0.5);
      band.note("guitar", tone(lift + 3, 60), at + AFTER + 0.115, soft * 0.7, 0.5);
      return;
    }
    case "land.close": {
      const many = power > 0.85 ? 6 : 4;
      for (let i = 0; i < many; i++) {
        const last = i === many - 1;
        band.note("piano", tone(i + 1, 60), at + AFTER + i * 0.062, soft * (0.6 + (0.4 * i) / many), last ? 0.9 : 0.16);
        if (power > 0.85 && i > 1) band.note("guitar", tone(i - 1, 60), at + AFTER + i * 0.062, soft * 0.7, last ? 0.7 : 0.14);
      }
      if (power > 0.85) for (const step of [1, 2, 3]) band.note("horns", tone(step, 60), at + AFTER + many * 0.062, soft * 0.8, 0.34);
      return;
    }
    case "best":
      band.note("piano", tone(3, 72), at + 0.24, soft * 0.5, 0.12);
      band.note("piano", tone(4, 72), at + 0.33, soft * 0.62, 0.6);
      return;
    case "foresight":
      for (let i = 0; i < 8; i++) band.note(i % 2 ? "guitar" : "piano", tone(i, i % 2 ? 60 : 64), at + i * 0.075, 0.5 + i * 0.05, i === 7 ? 1.1 : 0.3);
      band.hit("open", at + 7 * 0.075, 0.6);
      return;
    case "count.end":
      band.hit("kick", at, 0.9);
      band.hit("snare", at, 0.7);
      band.note("bass", root, at, 0.9, 0.5);
      for (const pitch of chord.chop) band.note("piano", pitch + key + 12, at, 0.7, 0.6);
      band.note("guitar", tone(4, 60), at + 0.004, 0.7, 0.6);
      return;
    case "band.reveal":
      for (let i = 0; i < 8; i++) band.hit(i % 4 === 3 ? "snare" : "ghost", at + i * 0.052, 0.5 + i * 0.06);
      band.hit("crash", at + 0.42, 0.8);
      band.hit("kick", at + 0.42, 1);
      band.note("bass", root, at + 0.42, 1, 0.8);
      for (const step of [1, 2, 3, 4]) band.note("horns", tone(step, 60), at + 0.42, 0.95, 0.5);
      for (const step of [4, 5, 6]) band.note("piano", tone(step, 60), at + 0.42, 0.8, 1.1);
  }
}

/** How much louder the reward for a landing gets, for tests that watch the ladder. */
export const steepness = (from: number, to: number): number => gainOf(20 * Math.log10((0.35 + to * 0.65) / (0.35 + from * 0.65)));
