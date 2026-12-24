import { arm, gripped, onBall, onHip, onSide, onTip, palmed, plant, swing } from "../goals";
import { POCKET } from "./holds";
import { live, onLeft, onRight, rest } from "./rest";

/** Attitudes with the ball. */

/** The ball hangs from one hand as if it were an orange, the other hand is on the hip. */
export const palmBall = rest("palmBall", (page, call) => {
  page.key(0, { ...onLeft(0.13, 0.36), chest: [-18, -4, 6], head: [-4, -4, -2], ball: palmed("R", 30), R: arm(swing(-2, 17), swing(6, 15), { palm: [-0.1, -0.3, -1], fingers: [0.12, -1, 0.1], shape: "palm" }), L: onHip() });
  live(page, call, 1);
});

/** The ball between forearm and hip. */
export const ballHip = rest("ballHip", (page, call) => {
  page.key(0, {
    ...onRight(0.12, 0.44), chest: [18, -3, -5], ball: onSide("R", 0, 0.14, 0.02), R: onBall(0.72, -0.1, 0.7, { fingers: [-0.55, -0.45, 0.6], elbow: [0.8, 0, -1] }),
    L: arm(swing(-6, 18), swing(18, 4)),
  });
  live(page, call, -1);
});

/** A big man who holds the ball low with both hands and looks down at everybody kindly. */
export const holdLow = rest("holdLow", (page, call) => {
  page.key(0, {
    ...onRight(0.1, 0.36), pelvis: [-10, 1, 6], chest: [14, 5, -4], head: [3, 5, 3], ball: gripped(0.02, -0.78, 0.62, 20),
    L: onBall(0.95, 0.12, 0.3, { fingers: [-0.1, -0.9, 0.45] }), R: onBall(0.95, 0.12, 0.3, { fingers: [-0.1, -0.9, 0.45] }),
  });
  live(page, call, -1);
});

/** Both arms around the ball, forehead almost on it. The world can start when he is ready. */
export const hug = rest("hug", (page, call) => {
  page.key(0, {
    ...onLeft(0.08, 0.3), hips: [0.08, 0.945, 0], pelvis: [9, 2, -4], chest: [-12, 9, 4], head: [-3, 9, -5], shrug: [8, 8], ball: gripped(0.02, -0.12, 0.62, 30),
    R: onBall(-0.42, -0.3, 0.8, { behind: true, fingers: [-0.9, 0.3, -0.1], elbow: [0.9, -0.7, 0] }), L: onBall(-0.45, 0.35, 0.76, { behind: true, fingers: [-0.95, -0.15, -0.2], elbow: [0.9, -0.6, 0] }),
  });
  live(page, call, 1);
});

/** Ball on the hip, and a finger that shows somebody exactly where to stand. */
export const callIt = rest("callIt", (page, call) => {
  const show = (up: number): ReturnType<typeof arm> => arm(swing(34 + up, 26), swing(44 + up, 18), { shape: "point" });
  page.key(0, {
    ...onRight(0.1, 0.5), hips: [-0.1, 0.93, 0], pelvis: [-6, 4, 5], chest: [-16, 13, -7], head: [-4, 2, 3], ball: onSide("R", 0, 0.12, 0.06), R: onBall(0.72, -0.1, 0.7, { fingers: [-0.55, -0.45, 0.6], elbow: [0.8, 0, -1] }), L: show(0),
  });
  live(page, call, -1, (at) => { for (const by of [3, 8, 13]) { page.key(at + by, { L: show(14) }, "both"); page.key(at + by + 2, { L: show(-3) }, "in"); page.key(at + by + 4, { L: show(0) }, "out"); } });
});

/** The ball turns on one finger. */
export const spin = rest("spin", (page, call) => {
  page.key(0, {
    ...onLeft(0.13, 0.42), chest: [-15, -4, 7], head: [-8, -2, -7], ball: onTip("R", 0), R: arm([0.72, -0.66, 0.25], [0.42, 0.86, 0.28], { fingers: [0, 1, 0], palm: [-0.2, 0, 1], shape: "point" }), L: onHip(),
  });
  live(page, call, 1);
  page.track.ball.length = 0;
  for (let turn = 0; turn <= 12; turn++) page.key(turn * 8, { ball: onTip("R", turn * 360) }, "even");
});

/** Ball in the pocket, knees bent, a shoulder in front. He may shoot, pass or go. */
export const threat = rest("threat", (page, call) => {
  const set = { footR: plant(0.4, -0.12, 26), footL: plant(0.34, 0.3, 8) };
  page.key(0, { hips: [-0.06, 0.76, -0.04], pelvis: [-16, 18, 2], chest: [-30, 24, -4], head: [-10, -2, -3], ...set, ball: gripped(-0.62, -0.42, 0.42), ...POCKET });
  /* A jab: the free foot stabs at the floor and comes back, nothing else gives it away. */
  live(page, call, -1, (at) => {
    page.hold(0, at + 4);
    page.key(at + 6, { footL: plant(0.5, 0.52, 14) }, "in");
    page.nudge(at + 6, { hips: [0.09, -0.03, 0.05], chest: [6, 4, 5], head: [2, -2, 3] }, "in");
    page.hold(at + 6, at + 9);
    page.back(at + 12, 0);
  });
});

