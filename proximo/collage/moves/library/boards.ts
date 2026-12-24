import { BOARD_Z } from "../../contract";
import { BALL_RADIUS } from "../bones";
import { air, arm, flying, gripped, leg, loose, onCourt, stood, swing, type HandMore } from "../goals";
import type { V3 } from "../math";
import type { Page, Recipe } from "../recipe";
import { fly, GRAVITY, leap, STEP } from "./flights";
import { ABOVE, SIDES } from "./holds";
import { easy } from "./parts";

/** People who live off what others throw away. */

const open = (more: HandMore = {}): HandMore => ({ shape: "open", still: true, ...more });

/** Three steps from the left back to the resting place: the near foot, the far one, the near one again. At home after ten steps. */
function walkRight(page: Page, from: number, x: number, z: number): void {
  const free = leg(swing(16, 12), swing(-28, 4), 14);
  page.from(x * 0.78, z * 0.8).head(40);
  page.key(from + 2, { hips: [0, 0.94, 0], pelvis: [14, 4, -2], chest: [2, 4, 0], head: [-4, -3, 0], footL: free }, "both");
  page.stay(from + 2, "footR", 6);
  page.from(x * 0.5, z * 0.55);
  page.key(from + 4, { hips: [0, 0.93, 0], pelvis: [16, 3, 3], chest: [0, 0, -2], head: [-3, -4, 1], footL: stood(x * 0.4 + 0.22 * page.leg, z * 0.4 + 0.08, -14, -8) }, "both");
  page.stay(from + 4, "footR", 34);
  page.from(x * 0.26, z * 0.3);
  page.key(from + 5, { footR: free }, "both");
  page.stay(from + 5, "footL", 0);
  page.from(x * 0.04, 0).head(0);
  page.key(from + 7, { hips: [0, 0.94, 0], pelvis: [2, 1, 4], chest: [8, -3, -4], head: [0, -4, 2], footR: easy.footR }, "both");
  page.stay(from + 7, "footL", 28);
  page.key(from + 9, { footL: easy.footL }, "both");
  page.from(0, 0);
  page.key(from + 10, easy, "both");
}

/**
 * Nobody gets it but him. He is up before everybody else and taps it, down, up again before they have landed, and takes it with both hands at the
 * very top. Then the elbows go out, and the ball lives under his chin until he throws it to somebody who is already running.
 */
export const rebound: Recipe = {
  name: "rebound", still: 12, steps: 36, loop: false, travels: true, beats: { leave: 9, contact: 12, land: 17 },
  write(page, { rim }) {
    const { leg: long, bones } = page;
    const [left, right] = [[0.5 * long, 0.06], [-0.5 * long, 0.02]] as const;
    /* Back to the hoop, wide as a door, and he feels with both arms where the others are. */
    page.key(0, {
      hips: [-0.04, 0.66, -0.1], pelvis: [-6, 24, 2], chest: [-12, 24, 5], head: [6, -14, 8], footL: stood(...left, 32), footR: stood(...right, 34),
      L: arm([0.8, -0.5, -0.35], [0.85, -0.35, 0.1], open({ palm: [0, -0.4, -1] })), R: arm([0.8, -0.5, -0.35], [0.85, -0.35, 0.1], open({ palm: [0, -0.4, -1] })), ball: null,
    });
    page.key(2, { hips: [-0.06, 0.6, -0.1], chest: [-12, 30, 4], head: [2, -18, 6], L: arm([0.6, -0.78, -0.2], [0.55, -0.7, 0.45], open()), R: arm([0.6, -0.78, -0.2], [0.55, -0.7, 0.45], open()) }, "out");
    /* Up on his toes like a spring, one hand, a touch. */
    page.key(4, { hips: [-0.06, 1, 0], lift: 0, pelvis: [-8, 0, 4], chest: [-12, -2, 9], head: [0, -14, 8], footL: stood(...left, 32, 46), footR: stood(...right, 34, 46), R: arm([0.5, 0.6, 0.6], [0.3, 0.9, 0.3], open()), L: arm([0.85, 0, 0.45], [0.7, 0.35, 0.6], open()) }, "in");
    page.key(5, { lift: 0.24, chest: [-12, -4, 12], R: arm([0.34, 0.92, 0.1], [0.28, 0.95, 0], open({ palm: [-0.1, 0.5, 0.8] })), footL: flying(0.3, -0.93, -0.06, 42), footR: flying(0.26, -0.94, -0.02, 44) }, "out");
    page.key(6, { lift: 0.18, R: arm([0.44, 0.88, 0.1], [0.3, 0.94, 0.1], open()) }, "both");
    page.key(7, { hips: [-0.04, 0.94, 0], lift: 0, pelvis: [-8, 6, 2], chest: [-12, 6, 6], head: [2, -16, 7], footL: stood(...left, 32, 26), footR: stood(...right, 34, 26), R: arm([0.6, 0.1, 0.75], [0.4, 0.7, 0.6], open()), L: arm([0.6, 0, 0.8], [0.4, 0.6, 0.7], open()) }, "in");
    page.key(8, { hips: [-0.03, 0.7, -0.06], pelvis: [-6, 18, 0], chest: [-8, 22, 2], head: [2, -18, 5], footL: stood(...left, 32, 8), footR: stood(...right, 34, 8), R: arm([0.62, -0.5, 0.6], [0.5, 0.2, 0.85], open()), L: arm([0.62, -0.5, 0.6], [0.5, 0.2, 0.85], open()) }, "out");
    page.key(9, { hips: [0, 1, 0], lift: 0, pelvis: [-4, -2, 2], chest: [-4, -4, 4], head: [4, -14, 6], footL: stood(...left, 32, 48), footR: stood(...right, 34, 48), R: arm([0.45, 0.55, 0.7], [0.3, 0.88, 0.4], open()), L: arm([0.45, 0.55, 0.7], [0.3, 0.88, 0.4], open()) }, "in");
    /* The top. One knee keeps the neighbours away, everything else is as long as it gets. */
    page.key(12, {
      hips: [0.02, 1, 0.02], pelvis: [8, -6, -6], chest: [2, -9, -4], head: [4, -4, -2], ball: gripped(0, page.over(0.97), 0.1), ...ABOVE,
      footL: leg([0.72, -0.1, 0.7], [0.18, -0.92, -0.34], 34), footR: leg([0.2, -0.95, -0.16], [0.16, -0.8, -0.58], 48),
    }, "out");
    const top = 0.42 + long * 0.34;
    leap(page, 9, 12, 13, 17, 0, top);
    /* Down with it, out of everybody's reach: elbows like the mirrors of a truck. */
    const chin = (out: number, up: number): object => ({ ball: gripped(out, up, 0.62), L: SIDES.L, R: SIDES.R });
    page.key(13, { chest: [4, -2, -3], ...chin(0.5, 1.15) }, "even");
    page.key(14, { pelvis: [2, 14, -2], chest: [2, 12, -2], head: [2, 0, 0], ...chin(0.34, 0.62), footL: leg([0.6, -0.2, 0.75], [0.2, -0.9, -0.3], 24), footR: leg([0.5, -0.45, 0.7], [0.2, -0.8, -0.5], 28) }, "both");
    page.key(17, { hips: [0, 0.94, 0], pelvis: [0, 8, 0], chest: [-2, 10, 0], head: [0, 0, 0], ...chin(0, 0.28), footL: stood(...left, 28, 18), footR: stood(...right, 30, 12) }, "in");
    page.key(19, { hips: [0, 0.62, -0.06], pelvis: [0, 26, 0], chest: [-4, 30, 0], head: [-2, -2, 0], shrug: [10, 10], ...chin(0, 0.16), footL: stood(...left, 28), footR: stood(...right, 30) }, "out");
    page.key(21, { hips: [-0.06, 0.7, -0.04], pelvis: [-14, 20, 2], chest: [-34, 22, -4], head: [-12, -4, -4], ...chin(0, 0.16) }, "in");
    page.key(23, { hips: [0.06, 0.72, -0.04], pelvis: [12, 18, -2], chest: [30, 20, 4], head: [12, -4, 4], ...chin(0, 0.18) }, "both");
    page.key(24, { ball: gripped(-0.62, 0.62, 0.45) }, "even");
    /* And out to whoever runs: two hands over the head, a long step after it. */
    page.key(25, { hips: [-0.06, 0.88, 0], pelvis: [4, 2, 3], chest: [20, -8, -5], head: [16, -5, -1], shrug: [0, 0], ball: gripped(-0.12, page.over(0.7), 0), ...ABOVE, footL: stood(...left, 40, 20) }, "both");
    page.from(0.1, 0.02);
    page.key(27, { hips: [0.1, 0.9, 0], pelvis: [22, 8, 6], chest: [32, 10, 12], head: [22, -4, 6], ball: gripped(0.5, 0.62, 0.72), L: SIDES.L, R: SIDES.R, footL: stood(0.62 * long, 0.12, 50), footR: stood(...right, 24, 26) }, "in");
    const from = page.ballAt(27);
    page.key(28, { L: arm([0.86, 0.2, 0.5], [0.85, -0.1, 0.5], open()), R: arm([-0.3, 0.1, 0.95], [-0.7, -0.1, 0.7], open()) }, "out");
    for (let step = 28; step <= 32; step++) page.key(step, { ball: step < 32 ? loose([from[0] + (step - 27) * 0.95, from[1] + (step - 27) * 0.13 - ((step - 27) ** 2) * 0.034, from[2] + (step - 27) * 0.12], (step - 27) * -40) : null }, step < 32 ? "even" : "hold");
    page.from(0, 0);
    page.key(30, { hips: [0.08, 0.94, 0], pelvis: [4, 2, 1], chest: [16, -2, 0], head: [8, -4, 2], footL: easy.footL, L: air(0.5, -0.62, 0.4), R: air(0.35, -0.55, 0.6) }, "both");
    page.stay(30, "footR", 16);
    page.key(32, { footR: easy.footR }, "both");
    page.key(35, easy, "both");
    /* The ball: off the iron, off his fingers, into both hands. */
    const touch = page.pose(5);
    const tip: V3 = [touch.rig.at.wristR[0] + touch.shift.x + 0.05, touch.rig.at.wristR[1] + touch.shift.y + bones.hand * 0.9 + BALL_RADIUS * 0.8, touch.rig.at.wristR[2] + touch.shift.z];
    const grab = page.ballAt(12);
    const held = { ball: gripped(0, page.over(0.97), 0.1) };
    page.key(0, { ball: loose([rim[0] + 0.2, rim[1] + 0.3, rim[2] + 0.2]) });
    fly(page, 0, [rim[0] + 0.2, rim[1] + 0.3, rim[2] + 0.2], 5, tip, 20);
    fly(page, 5, tip, 12, grab, -14, 100);
    page.key(12, held, "even");
  },
};

/** Somebody lays it up, and it stays on the glass, because there is a hand on it. He looks at it for a moment, up there. */
export const block: Recipe = {
  name: "block", still: 9, steps: 30, loop: false, travels: true, beats: { leave: 6, contact: 9, land: 13 },
  write(page, { rim }) {
    const { leg: long, bones } = page;
    const wide = 0.46 + bones.mass * 0.06;
    const guard = open({ palm: [0, 0.05, 1] });
    const [x, z] = [rim[0] - 0.42 - bones.shoulders * 0.25, rim[2] + 0.34];
    const [left, right] = [[x + 0.36 * long, z + 0.04], [x - 0.34 * long, z - 0.02]] as const;
    const spot: V3 = [x - bones.shoulders * 0.34, rim[1] + 0.52, rim[2] + BOARD_Z + BALL_RADIUS];
    page.key(0, {
      hips: [0.02, 0.7, -0.06], pelvis: [6, 20, 0], chest: [10, 22, 3], head: [-6, 0, 0], footL: stood(wide * long, 0.02, 28), footR: stood(-wide * long, 0.02, 30),
      L: arm([0.88, -0.3, 0.3], [0.7, 0.4, 0.55], guard), R: arm([0.88, -0.4, 0.2], [0.8, 0.2, 0.55], guard), ball: null,
    });
    /* He lets him go by, on purpose. */
    page.key(1, { head: [-24, -6, -5], chest: [-2, 22, -2] }, "out");
    page.from(x * 0.5, z * 0.4);
    page.key(3, { hips: [0, 0.74, 0], pelvis: [-18, 18, -5], chest: [-26, 20, -9], head: [-22, -10, -6], footR: stood(...right, 14), footL: stood(wide * long, 0.02, 4, 40), L: arm([0.7, -0.65, 0.2], [0.6, -0.4, 0.65], open()), R: arm([0.6, -0.75, -0.2], [0.55, -0.75, 0.3], open()) }, "even");
    page.from(x, z);
    page.key(5, { hips: [0, 0.62, -0.05], pelvis: [-12, 26, -1], chest: [-18, 32, -3], head: [-18, -16, -5], footL: stood(...left, 12), footR: stood(...right, 14), L: arm([0.55, -0.74, -0.35], [0.5, -0.8, 0.2], open()), R: arm([0.55, -0.74, -0.4], [0.5, -0.8, 0.15], open()) }, "even");
    page.key(6, { hips: [0, 1, 0], lift: 0, pelvis: [-14, -2, 3], chest: [-20, -4, 6], head: [-18, -16, -2], footL: stood(...left, 12, 48), footR: stood(...right, 14, 48), L: arm([0.6, 0, 0.75], [0.45, 0.6, 0.65], open()), R: arm([0.5, 0.2, 0.8], [0.35, 0.8, 0.5], open()) }, "in");
    /* The palm is on the ball, the ball is on the glass, and nobody goes anywhere. */
    const pin = onCourt([spot[0], spot[1] - 0.02, spot[2] + BALL_RADIUS], { fingers: [0.02, 0.98, -0.12], palm: [0, 0.05, -1], elbow: [1, 0, 0.35], shape: "open" });
    page.key(9, {
      hips: [0, 1, 0], pelvis: [-16, -8, 10], chest: [-24, -10, 16], head: [-14, -10, 9], R: pin, L: arm([0.92, -0.2, 0.3], [0.85, 0.2, 0.5], open({ shape: "fist" })),
      footL: leg([0.42, -0.62, 0.62], [0.16, -0.72, -0.66], 40), footR: leg([0.12, -0.98, -0.1], [0.16, -0.86, -0.46], 48),
    }, "out");
    const top = Math.max(0.24, page.liftFor(9, "R", 0.95));
    leap(page, 6, 9, 10, 13, 0, top);
    page.key(10, { R: pin, chest: [-24, -11, 17], footL: leg([0.44, -0.54, 0.68], [0.16, -0.68, -0.7], 40) }, "both");
    page.key(11, { pelvis: [-12, 4, 4], chest: [-18, 4, 6], head: [-10, -2, 3], R: arm([0.66, 0.5, 0.55], [0.5, 0.75, 0.4], open()), L: arm([0.85, 0.1, 0.4], [0.75, 0.35, 0.55], open()), footL: leg(swing(14, 14), swing(-30, 6), 34), footR: leg(swing(4, 12), swing(-24, 6), 36) }, "both");
    page.key(13, { hips: [0, 0.94, 0], lift: 0, pelvis: [-8, 8, 1], chest: [-12, 10, 2], head: [-6, 0, 0], footL: stood(...left, 18, 20), footR: stood(...right, 22, 12), R: air(0.72, 0.1, 0.5, open()), L: air(0.8, 0, 0.4, open()) }, "in");
    page.key(15, {
      hips: [0, 0.62, -0.05], pelvis: [-4, 26, 0], chest: [-6, 32, 0], head: [-4, 4, 0], footL: stood(...left, 18), footR: stood(...right, 22),
      R: arm([0.78, -0.58, 0.1], [0.55, -0.62, 0.6], open({ shape: "fist" })), L: arm([0.78, -0.58, 0.1], [0.55, -0.62, 0.6], open({ shape: "fist" })),
    }, "out");
    page.key(17, { hips: [0, 0.8, 0], pelvis: [-6, 12, 0], chest: [-8, 12, 0], head: [-6, 0, 0], R: arm(swing(-10, 28), swing(24, 12), { shape: "fist" }), L: arm(swing(-6, 28), swing(28, 12), { shape: "fist" }) }, "both");
    walkRight(page, 17, x, z);
    /* It was a good lay-up, too. */
    const from: V3 = [x - 1.5, 1.7, 0.5];
    page.key(3, { ball: loose(from) }, "hold");
    fly(page, 3, from, 9, spot, -20);
    page.key(10, { ball: loose(spot, -120) }, "even");
    let [high, speed] = [spot[1], 0];
    for (let step = 11; step <= 29; step++) {
      speed -= GRAVITY * STEP;
      high += speed * STEP;
      if (high < BALL_RADIUS) { high = BALL_RADIUS + (BALL_RADIUS - high) * 0.5; speed = -speed * 0.62; }
      page.key(step, { ball: loose([spot[0] - (step - 10) * 0.05, high, spot[2] + (step - 10) * 0.035], -120 + 9 * (step - 10)) }, "even");
    }
  },
};
