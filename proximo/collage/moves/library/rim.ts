import { RIM_RADIUS } from "../../contract";
import { air, flying, gripped, onBall, palmed, type HandGoal } from "../goals";
import type { V3 } from "../math";
import type { Page, Recipe } from "../recipe";

/** Everything that ends on the iron. First versions. */

/** A hand hooked over the front edge of the rim, `aside` metres from its middle (plus is the picture's right). */
export function onRim(rim: readonly [number, number, number], aside: number, out = 0): HandGoal {
  const deep = Math.sqrt(Math.max(0, RIM_RADIUS ** 2 - aside ** 2));
  return { on: "world", at: [rim[0] + aside, rim[1], rim[2] + deep], fingers: [out, 1, -0.12], palm: [0, 0.1, -1], elbow: [1, -0.2, 0.3], shape: "grip" };
}

/** Up quickly, almost still at the top, and down with violence. */
export function leap(page: Page, leave: number, top: number, fall: number, hit: number, height: number, peak: number): void {
  page.key(leave, { lift: 0 }, "in");
  page.key(Math.round((leave * 2 + top) / 3), { lift: peak * 0.62 }, "out");
  page.key(top, { lift: peak * 0.97 }, "out");
  page.key(Math.round((top + fall) / 2), { lift: peak }, "both");
  page.key(fall, { lift: peak * 0.985 }, "both");
  page.key(hit, { lift: height }, "in");
}

export const dunk: Recipe = {
  name: "dunk", steps: 36, loop: false, travels: true, beats: { leave: 11, slam: 20, land: 28 },
  write(page, { rim }) {
    const grip = onRim(rim, -0.2);
    const hang: readonly [number, number] = [rim[0] - 0.38, rim[2] + RIM_RADIUS + 0.12];
    page.key(0, {
      hips: [0, 0.86, 0], lift: 0, pelvis: [0, 8, 0], chest: [6, 12, 0], head: [0, 0, 0], footL: page.plant("L", 0.22, 0, 12), footR: page.plant("R", 0.24, 0, 14),
      ball: gripped(-0.2, 0, 0.6), L: onBall(1, 0.1, 0), R: onBall(0.9, -0.3, -0.2),
    });
    page.root = [-0.7, 0.5];
    page.key(4, { hips: [0, 0.82, 0], pelvis: [-10, 10, -8], chest: [-14, 12, -10], footR: page.plant("R", 0.24, 0.04, 26), footL: flying(0.1, -0.6, 0.35, 20), ball: gripped(-0.4, -0.05, 0.55) }, "both");
    page.root = [-1.15, 0.7];
    page.key(6, { hips: [0, 0.74, 0], pelvis: [14, 14, 2], chest: [16, 18, 4], footL: page.plant("L", 0.18, 0.05, 0), ball: gripped(-0.55, -0.15, 0.5) }, "both");
    page.root = [-0.85, 0.35];
    page.key(9, { hips: [0, 0.76, 0], pelvis: [24, 12, 6], chest: [30, 14, 8], footR: page.plant("R", 0.3, 0, 0), footL: flying(0.1, -0.68, -0.3, 30), ball: gripped(-0.6, 0.1, 0.5) }, "both");
    page.key(10, { footL: page.plant("L", -0.3, -0.05, 0) }, "both");
    page.key(11, { hips: [0.28, 1, -0.1], pelvis: [22, 0, 8], chest: [30, -2, 10], footL: page.plant("L", -0.3, -0.05, 0, 36), footR: flying(0.12, -0.5, 0.4, 30, 6, { knee: [0.4, 0.4, 1] }), ball: gripped(-0.7, 0.75, 0.35), L: onBall(1, 0.1, 0), R: onBall(0.9, -0.3, -0.2) }, "in");
    page.root = hang;
    const palm = { palm: [0.2, 0.35, 1], fingers: [0.35, 0.9, -0.3], shape: "palm", elbow: [1, 0.2, -0.3] } as const;
    page.key(14, {
      hips: [-0.12, 1, 0.12], pelvis: [16, 4, 10], chest: [24, 0, 16], head: [0, -2, 12], ball: palmed("R", 0), R: air(0.5, 0.84, -0.16, palm), L: air(0.86, 0.05, 0.36, { shape: "open", fingers: [1, 0.2, 0.2], palm: [0, -1, 0.3] }),
      footR: flying(0.34, -0.36, 0.3, 32, 10, { knee: [0.8, 0.3, 1] }), footL: flying(-0.02, -0.72, -0.5, 40),
    }, "out");
    page.key(18, { hips: [-0.06, 1, 0.08], pelvis: [14, 4, 12], chest: [18, 0, 18], head: [0, 0, 14], R: air(0.46, 0.9, -0.1, palm), L: air(0.9, 0.14, 0.3, { shape: "open", fingers: [1, 0.3, 0.2], palm: [0, -1, 0.3] }), footR: flying(0.4, -0.3, 0.24, 32, 10, { knee: [0.9, 0.3, 1] }), footL: flying(0, -0.68, -0.52, 44) }, "both");
    page.key(19, { ball: palmed("R", 0), R: air(0.26, 1, 0.24, { ...palm, palm: [0, -0.5, 1] }) }, "in");
    page.key(20, { hips: [0, 0.98, 0], pelvis: [10, 14, 4], chest: [10, 16, 6], head: [0, 4, 6], R: grip, L: air(0.72, -0.4, 0.4, { shape: "open" }), footR: flying(0.2, -0.55, 0.3, 30), footL: flying(0.06, -0.72, -0.2, 34) }, "in");
    const low = Math.max(0.06, page.liftFor(20, "R", 0.9));
    leap(page, 11, 15, 18, 20, low, low + 0.22 + page.arm * 0.12);
    page.key(23, { lift: Math.max(0.04, low - page.arm * 0.06), hips: [0.12, 0.98, 0], pelvis: [6, -6, -14], chest: [8, -2, -8], head: [0, 0, 0], footR: flying(0.16, -0.62, 0.3, 30), footL: flying(0.3, -0.7, 0.16, 34) }, "out");
    page.key(25, { lift: Math.max(0.03, low - page.arm * 0.07), hips: [0.02, 0.98, 0], pelvis: [4, 2, 4], chest: [6, 2, 4], R: grip, L: air(0.6, -0.6, 0.3) }, "both");
    page.key(28, { lift: 0, hips: [0, 0.94, 0.02], pelvis: [0, 4, 0], chest: [0, 6, 0], head: [0, 0, 0], footL: page.plant("L", 0.3, 0.05, 18, 16), footR: page.plant("R", 0.3, 0.05, 18, 16), R: air(0.6, 0.55, 0.3, { shape: "open" }), L: air(0.72, 0.1, 0.3, { shape: "open" }) }, "in");
    page.key(30, { hips: [0, 0.66, -0.02], pelvis: [0, 22, 0], chest: [0, 26, 0], head: [0, 4, 0], footL: page.plant("L", 0.3, 0.05, 18), footR: page.plant("R", 0.3, 0.05, 18), R: air(0.7, -0.3, 0.3, { shape: "open" }), L: air(0.7, -0.3, 0.3, { shape: "open" }) }, "out");
    page.key(35, { hips: [0, 0.95, 0], pelvis: [0, 0, 0], chest: [0, -4, 0], head: [0, -4, 0], R: air(0.42, -0.78, 0.2, { shape: "fist" }), L: air(0.42, -0.78, 0.2, { shape: "fist" }) }, "both");
    fall(page, rim, 20, 35);
  },
};

export const slam: Recipe = {
  name: "slam", steps: 32, loop: false, travels: true, beats: { leave: 7, slam: 15, land: 24 },
  write(page, { rim }) {
    const [left, right] = [onRim(rim, 0.2), onRim(rim, -0.2)];
    const wall = 0.1 + page.bones.mass * 0.05;
    page.key(0, {
      hips: [0, 0.88, 0], lift: 0, pelvis: [0, 8, 0], chest: [0, 10, 0], head: [0, 0, 0], footL: page.plant("L", 0.26, 0, 14), footR: page.plant("R", 0.26, 0, 14),
      ball: gripped(0, 0.1, 0.55), L: onBall(1, 0.1, 0), R: onBall(1, 0.1, 0),
    });
    const at: readonly [number, number] = [rim[0], rim[2] + RIM_RADIUS + wall];
    page.root = [at[0], at[1] + 0.12];
    page.key(2, { footL: flying(0.2, -0.72, 0.1, 20) }, "both");
    page.key(4, { hips: [0, 0.64, -0.02], pelvis: [0, 20, 0], chest: [0, 26, 0], head: [0, 2, 0], footL: page.plant("L", 0.34, 0, 20), footR: page.plant("R", 0.34, 0, 20), ball: gripped(0, -0.35, 0.62) }, "both");
    page.key(7, { hips: [0, 1, 0], pelvis: [0, -2, 0], chest: [0, -4, 0], head: [0, -4, 0], footL: page.plant("L", 0.34, 0, 20, 40), footR: page.plant("R", 0.34, 0, 20, 40), ball: gripped(0, 0.72, 0.6) }, "in");
    page.root = at;
    page.key(10, { hips: [0, 1, 0.02], pelvis: [0, 6, 2], chest: [0, -8, 3], head: [0, 2, 4], ball: gripped(-0.35, 1.95, -0.1), footL: flying(0.3, -0.42, -0.2, 34, 16, { knee: [0.9, -0.1, 1] }), footR: flying(0.34, -0.5, -0.24, 36, 16, { knee: [0.9, -0.1, 1] }) }, "out");
    page.key(13, { chest: [0, -10, 3], ball: gripped(-0.35, 1.92, -0.2), footL: flying(0.34, -0.36, -0.24, 36, 16, { knee: [1, -0.1, 1] }), footR: flying(0.38, -0.44, -0.28, 38, 16, { knee: [1, -0.1, 1] }) }, "both");
    page.key(15, { hips: [0, 0.98, 0.04], pelvis: [0, 16, 0], chest: [0, 14, 0], head: [0, 8, 0], L: left, R: right, footL: flying(0.22, -0.55, 0.3, 26, 14), footR: flying(0.24, -0.58, 0.26, 26, 14) }, "in");
    const low = Math.max(0.06, page.liftFor(15, "R", 0.86));
    leap(page, 7, 10, 13, 15, low, low + 0.2 + page.arm * 0.1);
    page.key(18, { lift: Math.max(0.04, low - page.arm * 0.08), hips: [0, 0.98, 0.1], pelvis: [0, -12, 0], chest: [0, -4, 0], head: [0, 0, 0], footL: flying(0.2, -0.66, 0.4, 24, 14), footR: flying(0.22, -0.7, 0.36, 24, 14) }, "out");
    page.key(21, { lift: Math.max(0.03, low - page.arm * 0.09), hips: [0, 0.98, 0], pelvis: [0, 6, 0], L: left, R: right, footL: flying(0.12, -0.9, 0.02, 30), footR: flying(0.14, -0.88, -0.04, 30) }, "both");
    page.key(24, { lift: 0, hips: [0, 0.94, 0.04], pelvis: [0, 6, 0], chest: [0, 6, 0], footL: page.plant("L", 0.34, 0.08, 20, 16), footR: page.plant("R", 0.34, 0.08, 20, 16), L: air(0.6, 0.6, 0.3, { shape: "open" }), R: air(0.6, 0.6, 0.3, { shape: "open" }) }, "in");
    page.key(26, { hips: [0, 0.66, 0], pelvis: [0, 20, 0], chest: [0, 24, 0], head: [0, 4, 0], footL: page.plant("L", 0.34, 0.08, 20), footR: page.plant("R", 0.34, 0.08, 20), L: air(0.72, -0.3, 0.3, { shape: "fist" }), R: air(0.72, -0.3, 0.3, { shape: "fist" }) }, "out");
    page.key(31, { hips: [0, 0.96, 0], pelvis: [0, -2, 0], chest: [0, -6, 0], head: [0, -5, 0], L: air(0.55, -0.62, 0.2, { shape: "fist" }), R: air(0.55, -0.62, 0.2, { shape: "fist" }) }, "both");
    fall(page, rim, 15, 31);
  },
};

export const hang: Recipe = {
  name: "hang", steps: 24, loop: true, travels: true,
  write(page, { rim }) {
    page.root = [rim[0], rim[2] + RIM_RADIUS + 0.12];
    const toes = (swing: number, lag: number): { footL: ReturnType<typeof flying>; footR: ReturnType<typeof flying> } => ({
      footL: flying(0.12 + lag, -0.8, 0.26 + swing * 0.1, 26, 12), footR: flying(0.16 - lag, -0.88, 0.02 + swing * 0.1, 32, 12),
    });
    page.key(0, { hips: [0.16, 0.98, 0], pelvis: [6, 2, -16], chest: [4, 0, -9], head: [0, 0, 2], L: onRim(rim, 0.22), R: onRim(rim, -0.22), ...toes(1, 0.12) });
    const low = Math.max(0.03, page.liftFor(0, "R", 0.93));
    page.key(0, { lift: low });
    page.key(6, { hips: [0, 0.98, 0], pelvis: [0, 4, 0], chest: [0, 2, 0], lift: low - 0.02, ...toes(0.4, 0.04) });
    page.key(12, { hips: [-0.16, 0.98, 0], pelvis: [-6, 2, 16], chest: [-4, 0, 9], head: [0, 0, -2], lift: low, ...toes(1, -0.12) });
    page.key(18, { hips: [0, 0.98, 0], pelvis: [0, 4, 0], chest: [0, 2, 0], lift: low - 0.02, ...toes(0.4, -0.04) });
  },
};

/** The ball after it was thrown down: through the ring, off the floor and away. */
export function fall(page: Page, rim: readonly [number, number, number], from: number, last: number): void {
  const start: V3 = [rim[0], rim[1] - 0.18, rim[2]];
  let [y, speed] = [start[1], -5.4];
  for (let i = from; i <= last; i++) {
    page.key(i, { ball: { on: "court", at: [start[0], y, start[2] + (i - from) * 0.02], roll: (i - from) * 14, held: false } }, i === from ? "in" : "even");
    speed -= 9.81 / 12;
    y += speed / 12;
    if (y < 0.23) { y = 0.23 + (0.23 - y) * 0.5; speed = -speed * 0.62; }
  }
}
