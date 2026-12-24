import { air, arm, dangle, gripped, leg, palmed, stood, swing } from "../goals";
import type { Page, Recipe } from "../recipe";
import { kissed, shotAtRim } from "./flights";
import { SIDES } from "./holds";
import { easy } from "./parts";
import { stepAcross, strollHome } from "./shooters";
import { GOOSENECK, jumpShot } from "./shot";

/** People who are paid to shoot. One mechanism, and everybody has a way of their own to get there and to walk away. */

const FACE = -38;

/** What a coach shows on the first day: one hard dribble, stop, straight up, straight down, hand in the jar. */
export const jumper: Recipe = {
  name: "jumper", still: 11, steps: 33, loop: false, travels: true, beats: { leave: 9, release: 12, land: 16 },
  write(page, call) {
    const [x, z] = [0.35 + 0.66 * page.leg, 0.06];
    stepAcross(page, x, z, FACE, 5);
    jumpShot(page, { x, z, face: FACE, set: 6, dip: 7, leave: 9, release: 12, land: 16, lift: 0.2 + page.leg * 0.2, high: 0.3 });
    strollHome(page, 22, x, z);
    shotAtRim(page, call, 12, 32, 11);
  },
};

/** Hardly jumps, ball far back over the head, and knows before anybody else. One finger goes up while it is still in the air. */
export const setShot: Recipe = {
  name: "setShot", still: 10, steps: 33, loop: false, travels: true, beats: { leave: 9, release: 11, land: 14 },
  write(page, call) {
    const [x, z] = [0.35 + 0.7 * page.leg, 0.06];
    stepAcross(page, x, z, FACE, 5);
    jumpShot(page, { x, z, face: FACE, set: 6, dip: 7, leave: 9, release: 11, land: 14, lift: 0.12, high: 0.75, back: 4, wide: 0.3, deep: 0.76 });
    strollHome(page, 20, x, z);
    const one = arm([0.7, 0.62, 0.1], [0.3, 0.95, 0], { shape: "point", still: true });
    page.key(20, { R: one }, "both");
    page.hold(20, 27, "handR");
    page.key(31, { R: easy.R }, "both");
    shotAtRim(page, call, 11, 32, 11);
  },
};

/** Away from everybody: up and backwards at the same time, one knee in front, and nobody in the world gets a hand on it. */
export const fadeaway: Recipe = {
  name: "fadeaway", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 9, release: 13, land: 17 },
  write(page, call) {
    const [x, z] = [0.3 + 0.5 * page.leg, 0.06];
    stepAcross(page, x, z, FACE, 5);
    jumpShot(page, { x, z, face: FACE, set: 6, dip: 7, leave: 9, release: 13, land: 17, lift: 0.26 + page.leg * 0.24, high: 0.5, drift: 0.42, tilt: 12, back: 11, legs: "scissors" });
    strollHome(page, 23, x + 0.42, z);
    shotAtRim(page, call, 13, 33, 11);
  },
};

/** The same idea on one leg. The other knee keeps the world at a distance. */
export const oneLeg: Recipe = {
  name: "oneLeg", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 9, release: 13, land: 17 },
  write(page, call) {
    const [x, z] = [0.35 + 0.5 * page.leg, 0.06];
    stepAcross(page, x, z, FACE, 5);
    jumpShot(page, { x, z, face: FACE, set: 6, dip: 7, leave: 9, release: 13, land: 17, lift: 0.18 + page.leg * 0.18, high: 0.7, drift: 0.34, tilt: 9, back: 13, legs: "knee" });
    /* The knee starts the jump, not the arms. */
    page.key(8, { footR: leg(swing(46, 8), swing(-14), 14) }, "in");
    page.key(9, { footR: leg(swing(78, 10), swing(-16), 24) }, "in");
    strollHome(page, 23, x + 0.34, z);
    shotAtRim(page, call, 13, 33, 11);
  },
};

/** Faces up, shows the ball, waits, and puts it on the one spot of the glass from which it always falls in. Nothing about it is exciting, that is the point. */
export const bank: Recipe = {
  name: "bank", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 10, release: 13, land: 16 },
  write(page, call) {
    const { leg: long } = page;
    const [x, z] = [0.3 + 0.62 * long, 0.12];
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [0.03, 0.84, -0.04], pelvis: [16, 14, -3], chest: [24, 20, 4], head: [6, -4, 0], footL: stood(0.4 * long, 0.02, 20), footR: stood(-0.36 * long, -0.02, 22), ball: gripped(0, 0.02, 0.6), ...SIDES,
    });
    page.key(1, { chest: [8, 20, -4], head: [-8, -5, -3], hips: [-0.05, 0.82, -0.03] }, "both");
    /* Pivots towards it on two slow feet. */
    page.from(x * 0.5, z * 0.5).head(FACE * 0.4);
    page.key(3, { hips: [0, 0.84, 0], pelvis: [-8, 12, 2], chest: [-16, 18, 3], head: [-14, -7, 0], footL: stood(x + 0.24 * long, z + 0.14, 2), footR: stood(-0.36 * long, -0.02, 12, 22), ball: gripped(-0.1, 0.2, 0.6) }, "both");
    page.from(x, z).head(FACE);
    page.key(5, { hips: [0, 0.8, -0.02], pelvis: [-34, 14, 0], chest: [-34, 18, 0], head: [-18, -6, 0], footR: stood(x - 0.2 * long, z - 0.1, 2), ball: gripped(-0.22, 0.1, 0.6) }, "both");
    page.hold(5, 6, "hips", "pelvis", "chest", "head");
    jumpShot(page, { x, z, face: FACE, set: 6, dip: 8, leave: 10, release: 13, land: 16, lift: 0.12 + long * 0.13, high: 0.45, deep: 0.74 });
    strollHome(page, 24, x, z);
    kissed(page, call, 13, 21, 23, 33, 0.24, 0.5);
  },
};

/** Two steps over the middle of the court, up at once, and he turns round and walks off before the ball has made up its mind. */
export const deepThree: Recipe = {
  name: "deepThree", like: "jumper", still: 11, steps: 36, loop: false, travels: true, beats: { leave: 9, release: 11, land: 15 },
  write(page, call) {
    const { leg: long } = page;
    const [x, z] = [0.75 + 1.15 * long, 0.34];
    stepAcross(page, x, z, -46, 5);
    jumpShot(page, { x, z, face: -46, set: 6, dip: 7, leave: 9, release: 11, land: 15, lift: 0.2 + long * 0.14, high: 0.15, deep: 0.74, wide: 0.24, tilt: -3 });
    walkOff(page, 17, x, z);
    shotAtRim(page, call, 11, 35, 14, 30);
  },
};

/** Turns his back on the hoop while the ball is up there, comes home with his arms open, and the shoulders have a little dance when the net moves. */
function walkOff(page: Page, from: number, x: number, z: number): void {
  const { leg: long } = page;
  const open = { shape: "open", palm: [0.2, 0.5, 1], still: true } as const;
  page.key(from + 1, { R: GOOSENECK }, "both");
  page.from(x * 0.84, z).head(-24);
  page.key(from + 3, { hips: [0, 0.92, 0], pelvis: [-10, 4, 3], chest: [6, -2, 4], head: [0, -5, 4], footL: stood(x + 0.24 * long, z + 0.06, -10, 30), footR: leg(swing(20, 14), swing(-14), 12), L: arm([0.6, -0.72, 0.2], [0.6, -0.4, 0.6], open), R: arm([0.7, -0.2, 0.4], [0.5, 0.5, 0.6], { shape: "relaxed", still: true }) }, "both");
  page.from(x * 0.55, z * 0.8).head(-40);
  page.key(from + 6, { hips: [0, 0.93, 0], pelvis: [-18, 3, -2], chest: [-6, -5, -4], head: [0, -6, -3], footR: stood(x * 0.5, z * 0.7, 6), footL: leg(swing(22, 6), swing(-18), 12), L: arm([0.72, -0.55, 0.2], [0.8, -0.05, 0.5], open), R: arm([0.72, -0.55, 0.2], [0.8, -0.05, 0.5], open) }, "both");
  page.from(x * 0.24, z * 0.5);
  page.key(from + 9, { hips: [0, 0.93, 0], pelvis: [-14, 2, 3], chest: [-2, -6, 8], head: [0, -7, 4], shrug: [16, 2], footL: stood(x * 0.3, z * 0.5 + 0.06, 0), footR: leg(swing(16, 10), swing(-20), 14) }, "both");
  page.from(0, 0).head(0);
  page.key(from + 11, { hips: [-0.04, 0.94, 0], pelvis: [-8, 1, -4], chest: [6, -6, -9], head: [2, -6, -4], shrug: [2, 16], footR: easy.footR, footL: stood(x * 0.3, z * 0.5 + 0.06, 0, 26) }, "in");
  page.key(from + 13, { hips: [-0.1, 0.945, 0], pelvis: [-11, 0, 6], chest: [12, -6, 7], head: [3, -6, 4], shrug: [16, 2], footL: easy.footL }, "both");
  page.key(from + 15, { chest: [14, -5, -8], shrug: [2, 14] }, "both");
  page.key(from + 18, { ...easy, L: dangle(-4, 19, 24) }, "both");
}

/** The ball is in one hand on the way up and the other arm keeps a big man off. For those who score over a shoulder. */
export const babyHook: Recipe = {
  name: "babyHook", like: "hook", still: 11, steps: 32, loop: false, travels: true, beats: { leave: 9, release: 12, land: 15 },
  write(page, call) {
    const { leg: long } = page;
    const x = 0.16 + 0.42 * long;
    stepAcross(page, x, 0.05, -20, 5);
    page.from(x, 0.05).head(0);
    page.key(7, { hips: [0, 0.78, -0.04], pelvis: [-24, 16, -4], chest: [-20, 18, -8], head: [-16, -6, -4], footL: stood(x + 0.12 * long, 0.08, 10), footR: leg(swing(24, 14), swing(-24), 18), ball: gripped(-0.3, 0.1, 0.55), ...SIDES }, "both");
    page.key(9, {
      hips: [0, 1, 0], lift: 0, pelvis: [-26, -2, 6], chest: [-14, -2, 10], head: [-16, -10, 6], footL: stood(x + 0.12 * long, 0.08, 10, 48), footR: leg(swing(70, 14), swing(-10), 20),
      ball: palmed("R"), R: arm([0.75, 0.55, 0.2], [0.55, 0.8, 0.1], { palm: [0, 0.6, 0.7], shape: "palm", still: true }), L: arm([0.75, 0.1, 0.6], [-0.1, 0.55, 0.8], { shape: "relaxed", still: true }),
    }, "in");
    page.from(x - 0.08, 0.02);
    page.key(11, { lift: 0.2 + long * 0.12, hips: [0, 1, 0], pelvis: [-24, -4, 9], chest: [-8, -4, 14], R: arm([0.4, 0.9, 0.05], [0.25, 0.96, 0], { palm: [-0.3, 0.6, 0.7], shape: "palm", still: true }), footL: leg(swing(-6, 4), swing(-24), 44), footR: leg(swing(62, 14), swing(-20), 26) }, "out");
    page.key(12, { lift: 0.22 + long * 0.12, R: arm([0.26, 0.96, 0], [0, 1, 0], { palm: [-0.6, 0.2, 0.6], shape: "palm", still: true }) }, "out");
    page.key(13, { R: arm([0.2, 0.97, 0], [-0.12, 0.98, 0.1], { fingers: [-0.85, 0.1, 0.3], palm: [-0.3, -0.9, 0.2], shape: "relaxed", still: true }) }, "out");
    page.from(x - 0.12, 0.02);
    page.key(15, { hips: [0, 0.95, 0], lift: 0, pelvis: [-20, 4, 2], chest: [-10, 4, 6], footL: stood(x + 0.06 * long, 0.08, 14, 18), footR: stood(x - 0.44 * long, 0.02, 20, 22), L: air(0.7, -0.2, 0.4, { shape: "open" }) }, "in");
    page.key(17, { hips: [0, 0.82, -0.03], pelvis: [-18, 12, 0], chest: [-12, 14, 3], footL: stood(x + 0.06 * long, 0.08, 14), footR: stood(x - 0.44 * long, 0.02, 20) }, "out");
    page.key(20, { hips: [0, 0.94, 0], pelvis: [-14, 3, 2], chest: [-8, 0, 2], head: [-12, -7, 2], R: arm([0.55, 0.3, 0.6], [0.2, 0.8, 0.5], { shape: "relaxed", still: true }), L: dangle(2, 18, 20) }, "both");
    strollHome(page, 21, x, 0.03);
    shotAtRim(page, call, 12, 31, 8, 26);
  },
};
