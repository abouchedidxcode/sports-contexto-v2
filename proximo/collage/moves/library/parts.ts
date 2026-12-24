import { air, arm, dangle, fixed, flying, leg, onHip, plant, stood, swing } from "../goals";
import type { Page } from "../recipe";
import type { Key } from "../track";

/** Pieces that many moves share: coming down, and how somebody stands when it is done. */

/**
 * Every finish ends in this drawing and every celebration begins with it, so one can follow the other: weight on the right leg, a hand on the
 * hip, the other one loose.
 */
export const easy = {
  hips: [-0.13, 0.955, 0], pelvis: [-12, 0, 7], chest: [17, -4, -6], head: [4, -4, 3], shrug: [0, 0], footR: fixed(plant(0.11, -0.05, 18)), footL: fixed(plant(0.42, 0.13, 40)),
  L: dangle(-4, 19, 24), R: onHip(),
} satisfies Key;

/**
 * Who celebrates keeps the feet of `easy` where they are and moves the weight over them. A foot that does go somewhere is lifted, and only while the
 * other one carries.
 */
export const feet = (heelL = 0, heelR = 0, turnL = 40, turnR = 18): Pick<Key, "footL" | "footR"> => ({ footL: plant(0.42, 0.13, turnL, heelL), footR: plant(0.11, -0.05, turnR, heelR) });
/** All of the weight on the right leg, as in `easy`, or on the left one. `by` is how far the hip goes out on top of that. */
export const overRight = (by = 0): Key => ({ hips: [-0.13 - by, 0.955, 0], lift: 0, pelvis: [-12, -1, 7], chest: [16, -3, -6], head: [4, -2, 2], ...feet() });
export const overLeft = (by = 0): Key => ({ hips: [0.38 + by, 0.95, 0.07], lift: 0, pelvis: [12, -1, -7], chest: [-16, -3, 6], head: [-4, -2, -2], ...feet(0, 8, 22, 36) });
/** On both legs, knees over the toes. `high` is the height of the hips. */
export const square = (high: number, by = 0): Key => ({ hips: [0.155 + by, high, 0], lift: 0, ...feet(0, 0, 30, 28) });

export interface Landing {
  x: number;
  z: number;
  /** Step at which the toes touch. */
  touch: number;
  /** Height of the hips at the lowest point, in leg lengths. */
  deep?: number;
  /** Steps from touching to the lowest point. */
  sink?: number;
}

/** Toes first, one foot a hair before the other, deep in the knees with the arms braking, then a step back to the middle and up. Over 7 steps after the touch. */
export function landing(page: Page, { x, z, touch, deep = 0.66, sink = 2 }: Landing): number {
  const { leg: long } = page;
  const wide = 0.33 + page.bones.mass * 0.06;
  const left = [x + wide * long, z + 0.05] as const;
  const right = [x - (wide + 0.02) * long, z] as const;
  page.from(x, z).head(0);
  page.key(touch - 1, { footL: flying(0.14, -0.88, 0.1, 34), footR: flying(0.16, -0.9, 0.02, 36) }, "both");
  page.key(touch, {
    hips: [0, 0.95, 0], lift: 0, pelvis: [-4, 4, 2], chest: [-6, 6, 3], head: [0, 0, 0], footL: stood(...left, 18, 22), footR: stood(...right, 22, 10),
    R: air(0.62, 0.34, 0.3, { shape: "open" }), L: air(0.8, 0.02, 0.3, { shape: "open" }),
  }, "in");
  const low = touch + sink;
  page.key(low, {
    hips: [-0.03, deep, -0.05], pelvis: [-4, 24, -1], chest: [-9, 30, -3], head: [-2, 5, 0], footL: stood(...left, 18), footR: stood(...right, 22),
    R: arm([0.72, -0.66, -0.15], [0.5, -0.8, 0.45], { shape: "open" }), L: arm([0.78, -0.55, 0.1], [0.6, -0.55, 0.6], { shape: "open" }),
  }, "out");
  /* Out of the knees and home in one go: the near foot first, the other one follows and stays a little in front. */
  page.from(x * 0.62, z * 0.6);
  const steps = leg(swing(20, 18), swing(-14, 10), 10);
  const near = x >= 0;
  page.key(low + 2, {
    hips: [0, 0.84, 0], pelvis: [-14, 10, -3], chest: [2, 12, 2], head: [0, 0, 0], footL: near ? stood(...left, 18, 14) : steps, footR: near ? steps : stood(...right, 22, 14),
    R: arm(swing(-14, 30), swing(20, 14), { shape: "fist" }), L: arm(swing(14, 26), swing(44, 8), { shape: "fist" }),
  }, "both");
  page.from(0, 0);
  page.key(low + 3, near ? { footR: easy.footR, footL: stood(...left, 18, 30) } : { footL: easy.footL, footR: stood(...right, 22, 30) }, "both");
  const up = low + 5;
  page.key(up, easy, "both");
  return up;
}
