import { air, arm, dangle, gripped, leg, loose, onBall, palmed, stood, swing } from "../goals";
import type { Page, Recipe } from "../recipe";
import { shotAtRim } from "./flights";
import { POCKET, THREAT, type Hands } from "./holds";
import { easy } from "./parts";
import { footing, GOOSENECK, jumpShot } from "./shot";

/** A hand on either side of the ball as we see it, whichever way the legs run. */
const GATHERED: Hands = { L: onBall(0.92, 0.1, 0.35, { still: true, fingers: [-0.25, -0.3, 0.9] }), R: onBall(0.92, -0.1, 0.25, { still: true, fingers: [-0.25, -0.35, 0.9] }) };

/** One hard dribble to the picture's right, away from the hoop, ending on the inside foot. The feet are set at `until`, the way `jumpShot` wants them. */
export function stepAcross(page: Page, x: number, z: number, face: number, until: number, wide = 0.26): void {
  const { leg: long } = page;
  const first = x * 0.52;
  const inside = footing({ x, z, face, wide }, long).right;
  page.from(0, 0).head(0);
  page.key(0, {
    hips: [0, 0.83, -0.02], pelvis: [-6, 13, 2], chest: [-14, 16, 4], head: [-12, -7, 0], footL: stood(0.33 * long, 0.02, 16), footR: stood(-0.35 * long, -0.04, 20),
    ball: gripped(-0.36, -0.05, 0.62), ...THREAT,
  });
  page.key(1, { hips: [-0.15, 0.77, 0], pelvis: [-10, 17, -3], chest: [-20, 20, -8], head: [-14, -4, -5], footL: stood(0.33 * long, 0.02, 16, 16), ball: gripped(-0.5, -0.3, 0.5), ...POCKET }, "out");
  page.from(first * 0.5, z * 0.4).head(66);
  page.key(2, {
    hips: [0, 0.79, 0], pelvis: [20, 16, 7], chest: [16, 20, 13], head: [2, -4, 5], footR: stood(-0.35 * long, -0.04, 8, 34), footL: leg(swing(48, 6), swing(-4), 10),
    ball: palmed("L"), L: arm([0.5, -0.8, 0.45], [0.35, -0.45, 0.9], { palm: [0, -1, 0], shape: "palm" }), R: air(0.5, -0.4, -0.35),
  }, "in");
  page.from(first + 0.06, z * 0.7);
  page.key(3, {
    hips: [0, 0.8, 0], pelvis: [24, 15, 5], chest: [12, 20, 10], footL: stood(first, z * 0.7 + 0.06, 0, -6), footR: leg(swing(-26, 4), swing(-58), 35),
    ball: loose([first + 0.55 * long, 0.23, z + 0.34]), L: arm([0.55, -0.72, 0.5], [0.4, -0.7, 0.6], { palm: [0, -1, 0], shape: "open" }), R: air(0.45, -0.4, 0.45),
  }, "even");
  page.from(first + (x - first) * 0.5, z).head(22);
  page.key(until - 1, {
    hips: [0, 0.82, 0], pelvis: [4, 16, 2], chest: [-6, 20, 2], head: [-12, -7, -2], footL: stood(first, z * 0.7 + 0.06, 40, 36), footR: leg([0.12, -0.86, 0.5], [-0.3, -0.92, 0.1], 4),
    ball: gripped(0.05, -0.35, 0.68), ...GATHERED,
  }, "even");
  page.from(x - 0.08, z).head(face);
  page.key(until, { hips: [0, 0.79, -0.02], pelvis: [face * 0.6, 17, -3], chest: [face * 0.6, 22, -5], head: [face * 0.5, -7, -3], footR: stood(...inside, 4), footL: leg([0.5, -0.8, 0.3], [0.2, -0.95, -0.35], 20), ball: gripped(-0.2, -0.38, 0.64), ...GATHERED }, "even");
}

/**
 * Walks home while the ball is in the air, eyes on the rim: the near foot goes past the other one, the far one follows, and he turns round to us. The
 * arm is the last thing that comes down, unless it has something else to do. Takes ten steps.
 */
export function strollHome(page: Page, from: number, x: number, z: number, lower = true): void {
  const { leg: long } = page;
  const near = Math.max(0.42 * long, x * 0.45);
  page.from(x - 0.2 * long, z).head(-66);
  page.stay(from + 1, "footL", 34);
  page.key(from + 1, { hips: [0, 0.93, 0], R: lower ? GOOSENECK : undefined }, "both");
  page.from(x - 0.34 * long, z);
  page.key(from + 2, { hips: [0, 0.95, 0], pelvis: [-32, 3, 3], chest: [-26, 1, 5], head: [-14, -8, 2], footL: leg(swing(16, 4), swing(-34), 14) }, "both");
  page.stay(from + 2, "footR", 6);
  if (lower) {
    page.key(from + 3, { R: arm([0.5, 0.1, 0.6], [0.3, 0.75, 0.55], { shape: "relaxed", still: true }) }, "both");
    page.key(from + 5, { R: arm([0.62, -0.66, 0.3], [0.35, 0.05, 0.9], { shape: "relaxed", still: true }) }, "both");
    page.key(from + 6, { R: arm([0.6, -0.78, 0.1], [0.4, -0.6, 0.65], { shape: "relaxed", still: true }) }, "both");
  }
  page.from((near + x) / 2 - 0.3 * long, z * 0.8);
  page.key(from + 4, { hips: [0, 0.92, 0], pelvis: [-30, 3, -2], chest: [-22, 0, 3], head: [-12, -7, 1], footL: stood(near, 0.13 * long, 6, -10), L: dangle(-14, 16, 24) }, "both");
  page.stay(from + 4, "footR", 30);
  page.from(near - 0.16 * long, z * 0.4).head(-40);
  page.key(from + 6, { hips: [0, 0.95, 0], pelvis: [-20, 2, 3], chest: [-8, -1, 1], head: [-6, -6, 2], footR: leg(swing(12, 6), swing(-36), 14), L: dangle(8, 17, 26) }, "both");
  page.stay(from + 6, "footL", 0);
  page.from(0, 0).head(0);
  page.key(from + 8, { hips: [-0.02, 0.94, 0], pelvis: [-12, 1, 4], chest: [8, -2, -3], head: [1, -5, 2], footR: easy.footR }, "both");
  page.stay(from + 8, "footL", 12);
  page.key(from + 10, easy, "both");
}

/** A big man who shoots over everybody: up as high as he can, legs folded behind him, the ball far above the head. */
export const highJumper: Recipe = {
  name: "highJumper", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 9, release: 13, land: 18 },
  write(page, call) {
    const [x, z] = [0.35 + 0.72 * page.leg, 0.06];
    const face = -38;
    stepAcross(page, x, z, face, 5);
    jumpShot(page, { x, z, face, set: 6, dip: 7, leave: 9, release: 13, land: 18, lift: 0.34 + page.leg * 0.34, legs: "tucked", high: 0.75, tilt: 5, back: 6, deep: 0.68 });
    strollHome(page, 22, x, z);
    shotAtRim(page, call, 13, 33, 11);
  },
};
