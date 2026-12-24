import { air, arm, fixed, leg, loose, onHip, plant, stood, swing, type Hand } from "../goals";
import type { Call, Page, Recipe } from "../recipe";
import type { Key } from "../track";
import { GRAVITY, STEP } from "./flights";

/** Not in his house. */

const open = { shape: "open", still: true } as const;
const finger = (side: number): Hand => arm([0.4, -0.72, 0.56], [0.26 + side * 0.2, 0.95, 0.2], { fingers: [0.05 + side * 0.34, 1, 0.05], palm: [0, 0, 1], shape: "point", still: true });
/** The pose of the finger: hip out, one hand on it, the other one says no. */
const no = (side: number): Key => ({
  hips: [-0.13, 0.955, 0], pelvis: [-10, -2, 7], chest: [12, -4, -6], head: [4 - side * 7, -2, 2 - side * 3], footR: plant(0.11, -0.04, 18), footL: plant(0.44, 0.12, 40), L: onHip(), R: finger(side),
});

/** No, no, no. */
export const wag: Recipe = {
  name: "wag", like: "wave", steps: 24, loop: true,
  write(page) {
    page.key(0, no(0));
    for (const [at, side] of [[2, 1], [5, -1], [8, 1], [11, -1], [14, 1], [17, 0]] as const) {
      page.key(at, { R: finger(side), head: no(side).head }, at === 17 ? "both" : "in");
      page.hold(at, at + 1, "handR", "head");
    }
    page.nudge(18, { hips: [0, -0.008, 0], chest: [0, 0.5, 0] });
    page.back(23, 0);
  },
};

/** A shot comes in from the left and goes back faster. Then he stands there and lifts one finger. */
export const swat: Recipe = {
  name: "swat", like: "block", still: 10, steps: 32, loop: false, travels: true, beats: { leave: 8, contact: 10, land: 14 },
  write(page, call) {
    const { leg: long, bones } = page;
    const wide = 0.52 + bones.mass * 0.06;
    const guard = { ...open, palm: [0, 0.05, 1] as const };
    const x = -0.42 * long;
    page.key(0, {
      hips: [0, 0.7, -0.05], pelvis: [0, 20, 0], chest: [4, 23, 0], head: [0, 2, 0], footL: plant(wide, 0.02, 26), footR: plant(wide, 0.04, 28),
      L: arm([0.9, -0.42, 0.2], [0.75, 0.1, 0.6], guard), R: arm([0.85, -0.3, 0.3], [0.6, 0.55, 0.5], guard),
    });
    /* Eyes first, then the feet. */
    page.key(2, { hips: [0.04, 0.69, -0.05], head: [-14, -2, -4], chest: [-6, 22, -3] }, "out");
    page.from(x * 0.6, 0);
    page.key(4, { hips: [0, 0.7, -0.03], pelvis: [-8, 18, -4], chest: [-12, 20, -6], head: [-18, -6, -6], footR: stood(x - wide * long * 0.8, 0.05, 32), footL: stood(wide * long, 0.02, 12, 26) }, "even");
    page.from(x, 0);
    page.key(6, { hips: [0, 0.68, -0.03], pelvis: [-10, 18, -2], chest: [-14, 22, -4], head: [-18, -10, -6], footL: stood(x + wide * long * 0.72, 0.02, 18), L: arm([0.55, -0.8, -0.15], [0.5, -0.7, 0.5], open), R: arm([0.55, -0.82, -0.2], [0.4, -0.85, 0.3], open) }, "even");
    page.key(7, { L: arm([0.6, -0.62, 0.45], [0.55, -0.2, 0.8], open), R: arm([0.5, -0.55, 0.65], [0.4, 0, 0.9], open) }, "even");
    page.key(8, { hips: [0, 0.995, 0], lift: 0, pelvis: [-8, -2, 3], chest: [-12, -3, 5], head: [-18, -12, -2], footL: stood(x + wide * long * 0.72, 0.02, 18, 46), footR: stood(x - wide * long * 0.8, 0.05, 32, 46), L: arm([0.8, 0.2, 0.4], [0.7, 0.6, 0.3], open), R: arm([0.5, 0.75, 0.4], [0.35, 0.9, 0.2], open) }, "in");
    page.key(9, { lift: 0.26 + 0.1 * long, footL: leg(swing(14, 10), swing(-52, 6), 42), footR: leg(swing(-4, 6), swing(-22, 4), 46), R: arm([0.44, 0.88, 0.1], [0.4, 0.92, 0], open) }, "out");
    const top = 0.34 + 0.16 * long;
    page.key(10, { hips: [0, 1, 0], lift: top, pelvis: [-8, -5, 8], chest: [-14, -6, 14], head: [-18, -10, 6], footL: leg(swing(24, 16), swing(-66, 6), 44), footR: leg(swing(-8, 6), swing(-30, 4), 46), R: arm([0.5, 0.86, 0.1], [0.5, 0.86, 0], { ...open, palm: [0.7, 0, 0.7] }), L: arm([0.9, 0, 0.3], [0.8, 0.3, 0.4], open) }, "out");
    const meet = page.palmAt(10, "R");
    /* The arm goes on through the ball, down and across. */
    page.key(11, { lift: top * 0.98, pelvis: [-10, 2, 2], chest: [-22, 6, -4], R: arm([0.92, 0.3, 0.3], [0.95, -0.1, 0.3], { ...open, palm: [0.3, -0.8, 0.5] }), L: arm([0.7, -0.5, -0.4], [0.7, -0.3, 0.2], open) }, "in");
    page.key(12, { lift: top * 0.8, chest: [-24, 12, -8], head: [-18, 0, -6], R: arm([0.7, -0.55, 0.45], [0.45, -0.85, 0.2], open) }, "out");
    page.from(x * 0.9, 0.02);
    const [left, right] = [[x * 0.9 + 0.4 * long, 0.05], [x * 0.9 - 0.42 * long, 0.02]] as const;
    page.key(14, { hips: [0, 0.94, 0], lift: 0, pelvis: [-6, 6, 0], chest: [-14, 10, 0], head: [-14, 0, -2], footL: stood(...left, 20, 16), footR: stood(...right, 26, 12), R: air(0.62, -0.5, 0.4, open), L: air(0.8, -0.2, 0.3, open) }, "in");
    page.key(16, { hips: [0, 0.72, -0.03], pelvis: [-4, 18, 0], chest: [-8, 24, 0], head: [-10, 2, 0], footL: stood(...left, 20), footR: stood(...right, 26), R: arm([0.75, -0.6, 0.1], [0.6, -0.6, 0.55], open), L: arm([0.75, -0.6, 0.1], [0.6, -0.6, 0.55], open) }, "out");
    /* Up to his full height and two steps back to the middle of his own paint. */
    page.from(x * 0.62, 0.02);
    page.key(18, { hips: [0, 0.91, 0], pelvis: [-4, 6, -4], chest: [0, 6, 1], head: [-7, -2, 0], footL: leg(swing(16, 18), swing(-26, 4), 14), R: arm([0.55, -0.8, 0.1], [0.35, -0.7, 0.6], open), L: arm([0.6, -0.78, 0.05], [0.4, -0.7, 0.55], open) }, "both");
    page.stay(18, "footR", 6);
    page.from(x * 0.2, 0.02);
    page.key(20, { hips: [0, 0.95, 0], pelvis: [-6, 0, 2], chest: [6, -4, -2], head: [-3, -4, 1], footL: fixed(plant(0.44, 0.12, 40)), L: arm([0.62, -0.75, 0], [0.5, -0.7, 0.4], open) }, "both");
    page.stay(20, "footR", 32);
    page.from(0, 0);
    page.key(22, { footR: fixed(plant(0.11, -0.04, 18)) }, "both");
    page.key(23, { ...no(0), R: finger(0.2) }, "both");
    page.key(25, no(1), "in");
    page.key(28, no(-1), "in");
    page.key(31, no(0), "both");
    ballIn(page, call, meet);
  },
};

function ballIn(page: Page, { rim }: Call, meet: readonly [number, number, number]): void {
  const time = 6 * STEP;
  const from = [meet[0] - 2.1, 1.75, rim[2] + 1.6] as const;
  const up = (meet[1] - from[1]) / time + 0.5 * GRAVITY * time;
  page.key(3, { ball: null }, "hold");
  for (let i = 0; i <= 5; i++) {
    const t = i * STEP;
    page.key(4 + i, { ball: loose([from[0] + ((meet[0] - from[0]) * t) / time, from[1] + up * t - 0.5 * GRAVITY * t * t, from[2] + ((meet[2] - from[2]) * t) / time], -34 * i) }, i ? "even" : "hold");
  }
  page.key(10, { ball: loose(meet, -204) }, "even");
  /* Out of the picture, into the third row. */
  let [x, y, z, fall] = [meet[0], meet[1], meet[2], 2.2];
  for (let i = 11; i <= 18; i++) {
    x -= 1.02; z += 0.2; fall += GRAVITY * STEP; y -= fall * STEP;
    page.key(i, { ball: i < 17 ? loose([x, Math.max(0.23, y), z], -204 + 60 * (i - 10)) : null }, i < 17 ? "even" : "hold");
  }
}
