import type { Vec3 } from "../../contract";
import { cross, mix, reach, scale, size, square, sub, unit } from "./vector";
import type { Patch } from "./patches";
import type { Rails } from "./rails";

/** A limb of two bones: two pipes that end in round caps inside each other at the hinge, so it can fold as far as it likes without tearing. */
export interface LimbLine {
  root: Vec3; middle: Vec3; end: Vec3;
  /** Which way is the front of the first and of the second bone. A pipe keeps its front all along: the muscles twist, the sheet around them must not. */
  fronts: readonly [Vec3, Vec3];
  /** Widest radius at root, upper middle, hinge, lower middle and end. */
  guess: readonly [number, number, number, number, number];
  /** Share of the upper bone at which the first pipe starts, with or without a round cap. */
  from: number;
  cap: boolean;
  /** How far past the end the second pipe runs, in metres. */
  over: number;
}

const guessAt = (guess: LimbLine["guess"], at: number): number => {
  const spot = Math.min(3.999, Math.max(0, at * 2));
  const index = Math.floor(spot);
  return mix(guess[index] as number, guess[index + 1] as number, spot - index);
};

/** Rings of a cap, the pole included. */
const CAP = 5;
/** A ray may not go further than this many times the widest radius, so it never comes out on the far side of the other pipe. */
const FURTHEST = 1.75;

/** How many of the rings belong to the first pipe, its caps included. */
export const firstPipe = (rings: number, cap: boolean): number => {
  const start = cap ? CAP : 0;
  return start + Math.round((rings - start - CAP * 2) * 0.52) + CAP;
};

export function layLimb(rails: Rails, patch: Patch, rings: number, line: LimbLine): void {
  const { root, middle, end, fronts, cap, over, from } = line;
  const [up, low] = [sub(middle, root), sub(end, middle)];
  const start = cap ? CAP : 0;
  const split = firstPipe(rings, cap);
  const first = split - start - CAP;
  const past = over / Math.max(0.01, size(low));
  let index = 0;
  /** One ring at `at` on the limb, its rays leaning by `lean` radians along the bone. */
  const ring = (at: number, lean: number): void => {
    const upper = index < split;
    const bone = upper ? up : low;
    const along = unit(bone);
    const place = upper ? reach(root, bone, at) : reach(middle, bone, at - 1);
    const ahead = square(upper ? fronts[0] : fronts[1], along);
    const right = cross(scale(along, -1), ahead);
    const guess = guessAt(line.guess, at);
    if (lean === 0) rails.ring(patch, index++, place, right, ahead, guess, guess * FURTHEST, at);
    else {
      const flat = Math.max(0.03, Math.cos(lean));
      const further = (Math.sign(lean) * Math.min(1.2, Math.abs(Math.tan(lean))) * guess) / Math.max(0.01, size(bone));
      rails.ring(patch, index++, place, scale(right, flat), scale(ahead, flat), guess, guess * 1.6, at === 1 ? at + further : at, scale(along, Math.sin(lean)));
    }
  };
  const quarter = Math.PI / 2 / CAP;
  for (let step = 0; step < start; step++) ring(from, (step - CAP) * quarter);
  for (let step = 0; step < first; step++) ring(from + (1 - from) * (step / (first - 1)), 0);
  for (let step = 1; step <= CAP; step++) ring(1, step * quarter);
  for (let step = 0; step < CAP; step++) ring(1, (step - CAP) * quarter);
  const second = rings - split - CAP;
  for (let step = 0; step < second; step++) ring(1 + (1 + past) * (step / (second - 1)), 0);
}
