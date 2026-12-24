import { air, arm, flying, stood, swing, type Hand } from "../goals";
import type { Page } from "../recipe";

/** Pieces that many moves share: coming down, standing up. */

export interface Landing {
  x: number;
  z: number;
  /** Step at which the toes touch. */
  touch: number;
  /** Height of the hips at the lowest point, in leg lengths. */
  deep?: number;
  /** Steps from touching to the lowest point, and from there to standing. */
  sink?: number;
  rise?: number;
}

/** Toes first, one foot a hair before the other, deep in the knees with the arms braking, and up again. */
export function landing(page: Page, { x, z, touch, deep = 0.66, sink = 2, rise = 4 }: Landing): number {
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
  const up = low + rise;
  page.key(up, { hips: [-0.05, 0.955, 0], pelvis: [-9, 1, 4], chest: [-13, -5, -3], head: [-3, -4, 3], ...proud }, "both");
  return up;
}
const clenched: Hand = arm(swing(-10, 24), swing(26, 4), { shape: "fist" });
/** Chest out, fists low. */
export const proud: { L: Hand; R: Hand } = { L: clenched, R: arm(swing(-14, 28), swing(34, 6), { shape: "fist" }) };
