import { air, arm, gripped, leg, loose, onBall, palmed, stood, swing } from "../goals";
import type { Page } from "../recipe";
import { POCKET, THREAT, type Hands } from "./holds";

/** The way to the rim: from the spot in front of the hoop out to the picture's right, a hard plant, and back in off the left foot. */

export interface Approach {
  /** Metres right of the start where the outside foot plants, and where the left foot takes off. */
  out: number;
  off: number;
  /** Depth of the way, plus is towards the viewer. */
  z: number;
}

export function wayFor(page: Page): Approach {
  const out = 0.55 + page.leg * 0.98;
  return { out, off: out * 0.6, z: 0.05 };
}

/** The ball at the right hip on the way in: one hand under it on the outside, the other one on top. Seen from the front, whichever way the legs run. */
export const carried = (up: number): Hands => ({ L: onBall(0.6, 0.45, 0.6, { still: true, fingers: [-0.6, 0.1, 0.6] }), R: onBall(0.75, -0.5, -0.1, { still: true, fingers: [-0.15, up, 1] }) });

/** Steps 0 to 9, the left foot leaves the floor at 10. The ball crosses over low from the left hand to the right one on the turn. */
export function driveOutAndBack(page: Page, way: Approach): void {
  const { leg: long } = page;
  const { out, off, z } = way;
  const first = out * 0.5;
  /* Feet that stand still keep these places. */
  const readyL = stood(0.34 * long, 0.02, 16);
  const readyR = stood(-0.36 * long, -0.04, 20);
  page.from(0, 0).head(0);
  page.key(0, {
    hips: [0, 0.82, -0.02], pelvis: [-6, 14, 2], chest: [-14, 17, 4], head: [-10, -6, 0], footL: readyL, footR: readyR,
    ball: gripped(-0.36, -0.08, 0.62), ...THREAT,
  });
  /* A look and a lean to the left: the lie. */
  page.key(1, { hips: [-0.17, 0.76, 0], pelvis: [-12, 18, -3], chest: [-22, 22, -9], head: [-14, -4, -6], footL: stood(0.34 * long, 0.02, 16, 18), ball: gripped(-0.55, -0.3, 0.5), ...POCKET }, "out");
  /* Off the right foot, all of him the other way. */
  page.from(first * 0.45, z).head(72);
  page.key(2, {
    hips: [0, 0.78, 0], pelvis: [20, 18, 8], chest: [16, 22, 15], head: [4, -2, 6], footR: stood(-0.36 * long, -0.04, 8, 34), footL: leg(swing(48, 6), swing(-4), 10),
    ball: palmed("L"), L: arm([0.5, -0.8, 0.45], [0.35, -0.45, 0.9], { palm: [0, -1, 0], shape: "palm" }), R: air(0.5, -0.4, -0.35),
  }, "in");
  page.from(first, z);
  page.key(3, {
    hips: [0, 0.8, -0.06], pelvis: [26, 16, 6], chest: [14, 22, 13], footL: stood(first, z + 0.06, 4), footR: leg(swing(-26, 4), swing(-58), 35),
    ball: loose([first + 0.62 * long, 0.23, z + 0.42]), L: arm([0.55, -0.72, 0.5], [0.4, -0.7, 0.6], { palm: [0, -1, 0], shape: "open" }), R: air(0.52, -0.35, 0.4),
  }, "even");
  page.from(first + (out - first) * 0.42, z);
  page.key(4, {
    hips: [0, 0.84, 0], pelvis: [16, 16, 4], chest: [2, 22, 6], footL: stood(first, z + 0.06, 4, 32), footR: leg(swing(44, 6), swing(-20), 12),
    ball: palmed("L"), L: arm([0.45, -0.8, 0.4], [0.2, -0.5, 0.85], { palm: [0, -1, 0], shape: "palm" }), R: air(0.62, -0.3, 0.3),
  }, "even");
  /* The outside foot hits the floor well outside of him and stops everything. */
  page.from(out - 0.42 * long, z).head(-20);
  page.key(5, {
    hips: [0, 0.72, 0], pelvis: [-8, 20, -6], chest: [-18, 26, -14], head: [-16, -4, -7], footR: stood(out, z, 24), footL: leg([0.62, -0.7, 0.2], [0.5, -0.8, -0.5], 24),
    ball: loose([out - 0.62 * long, 0.23, z + 0.5]), L: air(0.36, -0.62, 0.55, { shape: "open", palm: [-1, -0.3, 0] }), R: air(0.3, -0.62, 0.62, { shape: "open", palm: [-1, -0.2, 0] }),
  }, "in");
  page.from(out - 0.62 * long, z).head(-62);
  page.key(6, {
    hips: [0, 0.7, 0], pelvis: [-24, 22, -6], chest: [-30, 28, -15], footR: stood(out, z, 30, 16), footL: leg(swing(30, 8), swing(-30), 14),
    ball: palmed("R"), R: arm([0.55, -0.75, 0.3], [0.2, -0.6, 0.75], { palm: [-0.2, -1, 0], shape: "palm", still: true }), L: air(0.42, -0.5, 0.5),
  }, "out");
  page.from(off + 0.36 * long, z);
  page.key(7, {
    hips: [0, 0.76, 0], pelvis: [-34, 18, -8], chest: [-28, 24, -14], footR: stood(out, z, 30, 44), footL: leg(swing(52, 5), swing(10), 0),
    ball: gripped(-0.5, -0.35, 0.55), ...carried(-0.2),
  }, "even");
  /* The last step is long and low, heel first. */
  page.from(off + 0.17 * long, z);
  page.key(8, {
    hips: [0, 0.74, 0], pelvis: [-34, 10, -3], chest: [-28, 14, -6], head: [-16, -8, -4], footL: stood(off, z, 8, -10), footR: leg(swing(-20, 5), swing(-62), 34),
    ball: gripped(-0.6, -0.1, 0.5), ...carried(0),
  }, "even");
  page.from(off - 0.02 * long, z);
  page.key(9, {
    hips: [0, 0.86, 0], lift: 0, pelvis: [-32, 4, 2], chest: [-28, 6, 2], footL: stood(off, z, 8, 12), footR: leg(swing(54, 10), swing(-34), 20),
    ball: gripped(-0.66, 0.35, 0.5), ...carried(0.5),
  }, "even");
}
