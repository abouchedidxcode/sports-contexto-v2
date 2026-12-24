import type { Vec3 } from "../contract";
import { clamp, cross, distance, dot, qAxes, reach, set, square, sub, unit, v3, type Q4, type V3 } from "./math";

/** Two bones and a hinge: shoulder, elbow, wrist, or hip, knee, ankle. */

/** Longest share of a limb that is ever used. Joints stay a hair short of straight, so they never snap. */
export const STRAIGHT = 0.998;
/** Sharpest inside angle of elbow and knee, as a cosine (32 degrees). */
const FOLDED = Math.cos((32 * Math.PI) / 180);

const line = v3();
const dir = v3();
const bend = v3();
const x = v3();
const y = v3();
const z = v3();

export const shortest = (upper: number, lower: number): number => Math.sqrt(upper * upper + lower * lower - 2 * upper * lower * FOLDED);

/**
 * Puts the middle joint where the hinge wants it and writes the turns of both bones. `end` is moved into reach when the wish was too far or too
 * close. `pole` is the direction the middle joint points to. `front` is 1 when the limb folds away from its front (a knee) and -1 for an elbow.
 */
export function bendLimb(root: Vec3, end: V3, upper: number, lower: number, pole: Vec3, front: 1 | -1, middle: V3, upperTurn: Q4, lowerTurn: Q4): void {
  sub(end, root, line);
  const wish = Math.sqrt(dot(line, line));
  const long = clamp(wish, shortest(upper, lower), (upper + lower) * STRAIGHT);
  unit(line, dir);
  square(pole, dir, bend, BACK);
  const along = (upper * upper + long * long - lower * lower) / (2 * long);
  const aside = Math.sqrt(Math.max(0, upper * upper - along * along));
  reach(root, dir, along, middle);
  reach(middle, bend, aside, middle);
  reach(root, dir, long, end);
  cross(dir, bend, x);
  if (front === 1) set(x, -x[0], -x[1], -x[2]);
  unit(sub(root, middle, y), y);
  cross(x, y, z);
  qAxes(x, y, z, upperTurn);
  unit(sub(middle, end, y), y);
  cross(x, y, z);
  qAxes(x, y, z, lowerTurn);
}
const BACK: Vec3 = [0, 0, -1];
export { distance };
