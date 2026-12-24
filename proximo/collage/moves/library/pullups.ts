import { air, arm, gripped, leg, loose, palmed, stood, swing, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import { shotAtRim } from "./flights";
import { POCKET, SIDES, THREAT } from "./holds";
import { bounced } from "./ready";
import { strollHome } from "./shooters";
import { footing, jumpShot } from "./shot";

/** Shots that somebody had to earn first: the feet do the talking, the jumper is only the last word. */

const down = { palm: [0, -1, 0], shape: "palm" } as const;
const ready = { shape: "open", palm: [-0.3, -0.3, 1] } as const;
const FACE = -38;

/** One hard dribble at the hoop, the near foot slams the door, and he is suddenly two metres further back, alone. */
export const stepBack: Recipe = {
  name: "stepBack", like: "jumper", still: 13, steps: 36, loop: false, travels: true, beats: { leave: 11, release: 14, land: 18 },
  write(page, call) {
    const { leg: long } = page;
    const [x, z] = [0.3 + 0.95 * long, 0.12];
    const stop = -0.52 * long;
    page.from(0, 0).head(0);
    page.key(0, { hips: [0.04, 0.82, -0.03], pelvis: [-6, 14, 0], chest: [-14, 18, 4], head: [-8, -5, 0], footL: stood(0.34 * long, 0.04, 18), footR: stood(-0.34 * long, -0.04, 22), ball: gripped(-0.36, -0.1, 0.62), ...THREAT });
    page.key(1, { hips: [0.12, 0.78, -0.02], pelvis: [4, 16, 4], chest: [2, 20, 9], head: [-4, -4, 5], footR: stood(-0.34 * long, -0.04, 22, 16), ball: gripped(-0.4, -0.35, 0.5), ...POCKET }, "out");
    /* At the hoop, shoulder first. The ball is pushed out in front of him. */
    page.from(-0.12 * long, 0.02).head(-66);
    page.key(2, { hips: [0, 0.76, 0], pelvis: [-26, 20, -7], chest: [-20, 26, -14], head: [-12, -2, -6], footL: stood(0.34 * long, 0.04, 8, 36), footR: leg(swing(62, 6), swing(-34), 10), ball: palmed("R"), R: arm([0.4, -0.75, 0.55], [0.3, -0.62, 0.75], down), L: air(0.4, -0.35, 0.5) }, "in");
    page.from(stop + 0.3 * long, 0.06);
    page.key(3, { hips: [0, 0.74, 0], pelvis: [-32, 20, -6], chest: [-24, 28, -13], footR: stood(stop + 0.14 * long, -0.1, 6), footL: leg(swing(-10, 5), swing(-62), 32), ball: loose([stop - 0.2 * long, 0.23, 0.05]), R: arm([0.45, -0.7, 0.55], [0.35, -0.7, 0.6], { ...down, shape: "open" }) }, "even");
    /* The inside foot hits the floor far in front of him, and everything that went left is a spring now. */
    page.from(stop + 0.3 * long, 0.08).head(-50);
    page.key(5, { hips: [0, 0.66, -0.02], pelvis: [-30, 24, -4], chest: [-26, 30, -12], head: [-14, -4, -6], footL: stood(stop, 0.2, 4), footR: stood(stop + 0.14 * long, -0.1, 6, 30), ball: gripped(-0.35, -0.5, 0.5), ...POCKET }, "out");
    page.from(stop + 0.62 * long, 0.1);
    page.key(6, { hips: [0, 0.9, 0], pelvis: [-34, 6, 8], chest: [-34, 8, 12], head: [-16, -7, 6], footL: stood(stop, 0.2, 4, 48), footR: leg([-0.1, -0.9, -0.45], [-0.15, -0.85, -0.5], 24), ball: gripped(-0.1, -0.15, 0.55), ...SIDES }, "in");
    page.from(x - 0.3 * long, z);
    page.key(8, { hips: [0, 0.92, 0], lift: 0.12, pelvis: [-38, 2, 9], chest: [-38, 2, 12], head: [-18, -8, 6], footL: leg([-0.1, -0.78, 0.62], [0, -0.9, 0.35], 36), footR: leg([0.1, -0.86, -0.4], [0.1, -0.92, -0.3], 26), ball: gripped(-0.15, 0, 0.58) }, "out");
    jumpShot(page, { x, z, face: FACE, set: 9, dip: 9, leave: 11, release: 14, land: 18, lift: 0.16 + long * 0.16, high: 0.35, tilt: 6, back: 7, drift: 0.12, deep: 0.74 });
    page.key(9, { lift: 0 }, "in");
    strollHome(page, 22, x + 0.12, z);
    shotAtRim(page, call, 14, 35, 11);
  },
};

/** Down low with the ball far out on one side, a look, a shoulder, and it is on the other side with him behind it. Then straight up, higher than anybody that size may. */
export const killerCross: Recipe = {
  name: "killerCross", like: "jumper", still: 1, steps: 35, loop: false, travels: true, beats: { leave: 10, release: 13, land: 18 },
  write(page, call) {
    const { leg: long } = page;
    const [x, z] = [0.35 + 0.95 * long, 0.08];
    const low = { palm: [-0.35, -1, 0.1], shape: "palm" } as const;
    const first = 0.62 * long;
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [-0.14, 0.7, -0.05], pelvis: [-10, 22, 4], chest: [-16, 28, -8], head: [-8, -4, 2], footL: stood(0.5 * long, 0.08, 28, 12), footR: stood(-0.46 * long, 0, 32),
      R: arm([0.62, -0.75, 0.2], [0.55, -0.72, 0.42], low), L: arm([0.45, -0.72, 0.52], [0.05, -0.35, 0.93], ready), ball: palmed("R"),
    });
    /* Everything goes left except him. */
    page.key(2, { hips: [-0.24, 0.66, -0.03], pelvis: [-16, 22, 3], chest: [-26, 28, -13], head: [-16, -2, -3], R: arm([0.72, -0.66, 0.2], [0.62, -0.66, 0.42], low), ball: palmed("R"), footL: stood(0.5 * long, 0.08, 28, 24) }, "out");
    page.key(3, { hips: [-0.08, 0.6, -0.03], pelvis: [0, 24, 2], chest: [-2, 34, 0], head: [-4, 0, 2], R: arm([0.5, -0.82, 0.3], [0.0, -0.8, 0.6], { ...low, palm: [-0.8, -0.6, 0.1] }), ball: palmed("R") }, "in");
    page.from(first * 0.45, z * 0.4).head(24);
    page.key(5, {
      hips: [0, 0.64, 0], pelvis: [22, 24, 6], chest: [16, 30, 14], head: [4, -2, 6], footR: stood(-0.46 * long, 0, 10, 36), footL: leg(swing(42, 16), swing(-8, 6), 10),
      L: arm([0.6, -0.74, 0.3], [0.5, -0.76, 0.42], { palm: [-0.35, -1, 0.1], shape: "palm" }), R: air(0.4, -0.5, 0.4), ball: palmed("L"),
    }, "out");
    bounced(page, 3, 4, 5, page.palmAt(3, "R"), page.palmAt(5, "L"));
    page.from(first + 0.1 * long, z).head(60);
    page.key(6, { hips: [0, 0.78, 0], pelvis: [16, 18, 4], chest: [8, 24, 8], footL: stood(first, z + 0.06, 0, -4), footR: leg(swing(-22, 4), swing(-54), 32), ball: loose([first + 0.5 * long, 0.23, z + 0.3]), L: arm([0.52, -0.72, 0.5], [0.4, -0.72, 0.55], { ...down, shape: "open" }), R: air(0.45, -0.42, 0.45) }, "even");
    page.from(x - 0.16 * long, z).head(FACE);
    page.key(7, { hips: [0, 0.78, 0], pelvis: [-20, 17, -2], chest: [-24, 22, -4], head: [-18, -7, -2], footR: stood(...footing({ x, z, face: FACE }, long).right, 4), footL: leg([0.5, -0.8, 0.3], [0.2, -0.95, -0.35], 20), ball: gripped(-0.15, -0.4, 0.64), ...SIDES }, "even");
    jumpShot(page, { x, z, face: FACE, set: 8, dip: 8, leave: 10, release: 13, land: 18, lift: 0.3 + long * 0.3, high: 0.3, legs: "scissors", deep: 0.68, tilt: 5, back: 5 });
    strollHome(page, 22, x, z);
    shotAtRim(page, call, 13, 34, 11);
  },
};

/** Through the legs, two steps to his spot, stops as if he had hit a wall, and lets it go leaning away. He has done this ten thousand times. */
export const pullUp: Recipe = {
  name: "pullUp", like: "jumper", still: 12, steps: 34, loop: false, travels: true, beats: { leave: 10, release: 13, land: 17 },
  write(page, call) {
    const { leg: long } = page;
    const [x, z] = [0.35 + 0.72 * long, 0.08];
    const wait: Hand = air(0.12, -0.72, 0.32, { shape: "open", palm: [-1, -0.2, 0] });
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [-0.02, 0.76, -0.05], pelvis: [12, 18, 0], chest: [20, 24, 0], head: [2, -4, 2], footL: stood(0.24 * long, 0.34 * long, 10), footR: stood(-0.34 * long, -0.12, 34, 14),
      R: arm([0.5, -0.82, 0.1], [0.42, -0.72, 0.5], down), L: air(0.35, -0.5, 0.4), ball: palmed("R"),
    });
    page.key(1, { hips: [-0.02, 0.72, -0.05], R: arm([0.42, -0.88, 0.15], [-0.1, -0.86, 0.45], { palm: [-0.9, -0.5, 0.1], shape: "palm" }), ball: palmed("R"), L: wait }, "in");
    page.key(3, { hips: [0.05, 0.76, -0.03], pelvis: [16, 18, 4], chest: [18, 22, 9], head: [4, -5, 5], L: arm([0.52, -0.8, 0.25], [0.42, -0.6, 0.65], down), R: air(0.45, -0.4, 0.4), ball: palmed("L") }, "out");
    bounced(page, 1, 2, 3, page.palmAt(1, "R"), page.palmAt(3, "L"));
    page.from(x * 0.5, z * 0.6).head(60);
    page.key(5, { hips: [0, 0.79, 0], pelvis: [20, 16, 6], chest: [10, 20, 10], footL: stood(0.24 * long, 0.34 * long, 0, 30), footR: leg(swing(40, 5), swing(-6), 6), ball: loose([x * 0.5 + 0.5 * long, 0.23, z + 0.32]), L: arm([0.5, -0.74, 0.45], [0.4, -0.72, 0.55], { ...down, shape: "open" }) }, "even");
    page.stay(6, "footL", 48);
    page.from(x - 0.1 * long, z).head(FACE);
    page.key(7, { hips: [0, 0.74, -0.02], pelvis: [-28, 18, -3], chest: [-28, 22, -6], head: [-18, -7, -3], footR: stood(...footing({ x, z, face: FACE }, long).right, 4), footL: leg([0.5, -0.8, 0.3], [0.2, -0.95, -0.35], 20), ball: gripped(-0.15, -0.38, 0.64), ...SIDES }, "in");
    jumpShot(page, { x, z, face: FACE, set: 8, dip: 8, leave: 10, release: 13, land: 17, lift: 0.18 + long * 0.18, high: 0.4, legs: "scissors", tilt: 9, back: 8, drift: 0.2, deep: 0.72 });
    strollHome(page, 21, x + 0.2, z);
    shotAtRim(page, call, 13, 33, 11);
  },
};
