import type { Vec3 } from "../../contract";
import { cross, dot, lerp, mix, reach, scale, size, smooth, spin, square, sub, unit, type V3 } from "./vector";
import type { Patch } from "./patches";
import type { Rails } from "./rails";

/** A limb of two bones, seen as one bent pipe. */
export interface LimbLine {
  root: Vec3; middle: Vec3; end: Vec3;
  /** Which way is the front at the root, at the hinge and at the end. They may differ, the pipe twists. */
  fronts: readonly [Vec3, Vec3, Vec3];
  /** Widest radius at root, upper middle, hinge, lower middle and end. */
  guess: readonly [number, number, number, number, number];
  /** Share of the upper bone at which the pipe starts, with or without a round cap. */
  from: number;
  cap: boolean;
  /** How far past the end it runs, in metres. */
  over: number;
}

/** Points on the middle of the limb, rounded at the hinge. `at` runs 0 to 1 on the upper bone and 1 to 2 on the lower one. */
function middleOf(line: LimbLine, at: number): { place: V3; along: V3 } {
  const { root, middle, end } = line;
  const up = sub(middle, root);
  const low = sub(end, middle);
  const round = 0.22;
  if (at <= 1 - round) return { place: reach(root, up, at), along: unit(up) };
  if (at >= 1 + round) return { place: reach(middle, low, at - 1), along: unit(low) };
  const share = (at - 1 + round) / (2 * round);
  const first = reach(root, up, 1 - round);
  const last = reach(middle, low, round);
  const place = lerp(lerp(first, middle, share), lerp(middle, last, share), share);
  /* The rings turn evenly through the bend, so that a folded elbow stays round. */
  const [into, out] = [unit(up), unit(low)];
  const turn = Math.acos(Math.min(1, Math.max(-1, dot(into, out))));
  return { place, along: turn < 0.02 ? into : spin(into, unit(cross(into, out), [1, 0, 0]), turn * share) };
}

const guessAt = (guess: LimbLine["guess"], at: number): number => {
  const spot = Math.min(3.999, Math.max(0, at * 2));
  const index = Math.floor(spot);
  return mix(guess[index] as number, guess[index + 1] as number, spot - index);
};

export function layLimb(rails: Rails, patch: Patch, rings: number, line: LimbLine): void {
  const { fronts, cap, over, end, middle } = line;
  const capRings = cap ? 6 : 0;
  const long = 2 + over / Math.max(0.01, size(sub(end, middle)));
  for (let ring = 0; ring < rings; ring++) {
    const share = ring < capRings ? 0 : (ring - capRings) / (rings - 1 - capRings);
    /* Rings crowd at the hinge, where the form turns. */
    const even = line.from + (long - line.from) * share - 1;
    const at = 1 + even * (1 - 0.6 * Math.exp(-((even / 0.42) ** 2)));
    const { place, along } = middleOf(line, at);
    const front = at < 1 ? lerp(fronts[0], fronts[1], smooth(0, 1, at)) : lerp(fronts[1], fronts[2], smooth(1.05, 2, at));
    const ahead = square(front, along);
    const right = cross(scale(along, -1), ahead);
    const guess = guessAt(line.guess, at);
    if (ring < capRings) {
      const angle = ((capRings - ring) / capRings) * Math.PI * 0.5;
      const cos = Math.max(0.03, Math.cos(angle));
      rails.ring(patch, ring, place, scale(right, cos), scale(ahead, cos), guess, guess * 1.6, at, scale(along, -Math.sin(angle)));
    } else rails.ring(patch, ring, place, right, ahead, guess, guess * (1.75 + 1.1 * smooth(0.42, 0.1, Math.abs(at - 1))), at);
  }
}
