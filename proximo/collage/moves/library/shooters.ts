import { air, arm, dangle, gripped, leg, loose, palmed, stood, swing } from "../goals";
import type { Page, Recipe } from "../recipe";
import { shotAtRim } from "./flights";
import { POCKET, SIDES, THREAT } from "./holds";
import { easy } from "./parts";
import { jumpShot } from "./shot";

/** One hard dribble to the picture's right, away from the hoop, ending on the inside foot. The feet are set at `until`. */
export function stepAcross(page: Page, x: number, z: number, face: number, until: number): void {
  const { leg: long } = page;
  const first = x * 0.52;
  const inside = x - 0.26 * long * Math.cos((face * Math.PI) / 180);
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
  page.from(first + (x - first) * 0.5, z);
  page.key(until - 1, {
    hips: [0, 0.83, 0], pelvis: [8, 16, 2], chest: [-4, 20, 2], head: [-12, -7, -2], footL: stood(first, z * 0.7 + 0.06, 0, 36), footR: leg(swing(40, 8), swing(-10), 4),
    ball: gripped(0.05, -0.35, 0.68), ...SIDES,
  }, "even");
  page.from(x - 0.08, z).head(face);
  page.key(until, { hips: [0, 0.79, -0.02], pelvis: [face * 0.6, 17, -3], chest: [face * 0.6, 22, -5], head: [face * 0.5, -7, -3], footR: stood(inside, z + 0.05, 4), footL: leg([0.5, -0.8, 0.3], [0.2, -0.95, -0.35], 20), ball: gripped(-0.2, -0.38, 0.64) }, "even");
}

/** Three easy steps home while the ball is in the air, watching it. The arm comes down last. */
export function strollHome(page: Page, from: number, x: number, z: number): void {
  page.from(x * 0.62, z).head(-64);
  page.key(from + 2, { hips: [0, 0.92, 0], pelvis: [-24, 4, 0], chest: [-24, 1, 4], head: [-14, -8, 2], footL: stood(x + 0.12, z + 0.04, 0, 30), footR: leg(swing(30, 4), swing(-8), 6) }, "both");
  page.from(x * 0.3, z * 0.7);
  page.key(from + 5, { hips: [0, 0.92, 0], pelvis: [-22, 3, 0], chest: [-18, 0, 3], head: [-12, -6, 2], footR: stood(x * 0.34, z * 0.7, 0), footL: leg(swing(24, 4), swing(-18), 10), L: dangle(-14, 16, 24) }, "both");
  page.from(0, 0).head(0);
  page.key(from + 4, { R: arm([0.6, -0.4, 0.5], [0.3, 0.3, 0.9], { shape: "relaxed", still: true }) }, "both");
  page.key(from + 6, { R: arm([0.62, -0.75, 0.1], [0.3, -0.55, 0.8], { shape: "relaxed", still: true }) }, "both");
  page.key(from + 6, { footR: stood(x * 0.34, z * 0.7, 0, 26), footL: easy.footL }, "both");
  page.key(from + 8, easy, "both");
}

/** A big man who shoots over everybody: up as high as he can, legs folded behind him, the ball far above the head. */
export const highJumper: Recipe = {
  name: "highJumper", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 9, release: 13, land: 18 },
  write(page, call) {
    const [x, z] = [0.35 + 0.72 * page.leg, 0.06];
    const face = -38;
    stepAcross(page, x, z, face, 5);
    jumpShot(page, { x, z, face, set: 6, dip: 7, leave: 9, release: 13, land: 18, lift: 0.34 + page.leg * 0.34, legs: "tucked", high: 0.75, tilt: 5, back: 6, deep: 0.68 });
    strollHome(page, 23, x, z);
    page.key(27, { R: arm([0.3, 0.75, 0.5], [0.2, 0.9, 0.35], { palm: [0.1, -0.75, -0.6], fingers: [0.35, -0.3, 0.8] }) }, "both");
    shotAtRim(page, call, 13, 33, 11);
  },
};
