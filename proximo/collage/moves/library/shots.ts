import { air, flying, gripped, onBall, palmed } from "../goals";
import type { Call, Page, Recipe } from "../recipe";
import type { V3 } from "../math";

const GRAVITY = 9.81;
const STEP = 1 / 12;

/** The ball from the hand through the middle of the rim and down through the net, with backspin. `air` is how many steps it flies. */
export function flight(page: Page, call: Call, release: number, last: number, air: number, spin = 30): void {
  const from: V3 = page.ballAt(release);
  const time = air * STEP;
  const speed: V3 = [(call.rim[0] - from[0]) / time, (call.rim[1] + 0.12 - from[1]) / time + 0.5 * GRAVITY * time, (call.rim[2] - from[2]) / time];
  for (let i = 1; release + i <= last; i++) {
    const t = i * STEP;
    const past = Math.max(0, t - time);
    const at: V3 = past === 0
      ? [from[0] + speed[0] * t, from[1] + speed[1] * t - 0.5 * GRAVITY * t * t, from[2] + speed[2] * t]
      : [call.rim[0], Math.max(0.23, call.rim[1] + 0.12 - 2.1 * past - 0.5 * GRAVITY * past * past), call.rim[2]];
    page.key(release + i, { ball: { on: "court", at, roll: -spin * i, held: false } }, "even");
  }
}

export const jumper: Recipe = {
  name: "jumper", steps: 26, loop: false, beats: { leave: 7, release: 9, land: 15 },
  write(page, call) {
    const turn = Math.max(-1, Math.min(1, call.rim[0] / 3)) * 14 + 12;
    const set = { palm: [0.1, 0.8, 0.5], fingers: [0.2, 0.7, -0.6], shape: "palm", elbow: [0.35, -1, 0.5] } as const;
    page.key(0, {
      hips: [0, 0.86, 0], lift: 0, pelvis: [turn, 6, 0], chest: [turn, 10, 0], head: [0, 0, 0],
      footL: page.plant("L", 0.2, -0.04, 6), footR: page.plant("R", 0.2, 0.08, 4),
      ball: gripped(-0.12, 0.1, 0.62), L: onBall(1, 0, 0.1, { fingers: [0, 0.7, 0.7] }), R: onBall(0.7, -0.5, -0.4, { fingers: [-0.1, 0.6, 0.8] }),
    });
    page.key(3, { hips: [0, 0.76, -0.03], pelvis: [turn, 12, 0], chest: [turn, 16, 0], ball: gripped(-0.2, -0.12, 0.6) }, "both");
    page.key(6, { hips: [0, 0.99, 0], pelvis: [turn, -2, 1], chest: [turn, -2, 5], head: [0, -2, 5], ball: gripped(-0.72, 0.86, 0.36), footL: page.plant("L", 0.2, -0.04, 6, 30), footR: page.plant("R", 0.2, 0.08, 4, 34), L: onBall(1, 0.3, 0.1, { fingers: [0, 1, 0.2] }), R: onBall(0.35, -0.75, -0.5, { fingers: [0, 0.6, -0.6] }) }, "in");
    page.key(7, { lift: 0 });
    page.key(8, { hips: [0, 0.99, 0], lift: 0.2, chest: [turn, -5, 7], ball: gripped(-0.72, 1.3, 0.24), footL: flying(0.02, -0.97, 0.02, 40), footR: flying(0.03, -0.95, -0.04, 44) }, "out");
    page.key(9, { lift: 0.27, chest: [turn, -5, 8], head: [0, -4, 6], ball: palmed("R", 0), R: air(0.18, 0.96, 0.1, set), L: air(0.18, 0.8, 0.3, { palm: [-1, 0, 0], fingers: [0.1, 1, 0], shape: "open" }) }, "out");
    page.key(11, { lift: 0.31, R: air(0.16, 0.97, 0.14, { palm: [0, -1, 0.5], fingers: [0, -0.35, 0.9], shape: "relaxed" }), L: air(0.3, 0.72, 0.3, { palm: [-1, 0, 0.2], fingers: [0.2, 1, 0], shape: "open" }), chest: [turn, -4, 8] }, "out");
    page.key(13, { lift: 0.2, footL: flying(0.02, -0.96, 0.02, 38), footR: flying(0.03, -0.95, 0, 40) }, "in");
    page.key(15, { lift: 0, hips: [0, 0.95, 0], footL: page.plant("L", 0.2, 0.06, 8, 12), footR: page.plant("R", 0.2, 0.14, 6, 14) }, "in");
    page.key(17, { hips: [0, 0.82, 0], pelvis: [turn, 6, 0], chest: [turn, 4, 6], footL: page.plant("L", 0.2, 0.06, 8), footR: page.plant("R", 0.2, 0.14, 6), R: air(0.2, 0.94, 0.2, { palm: [0, -1, 0.5], fingers: [0, -0.5, 0.8] }), L: air(0.55, 0.3, 0.4, { shape: "relaxed" }) }, "out");
    page.key(21, { hips: [0, 0.95, 0], pelvis: [turn, 0, 0], chest: [turn, 0, 5], head: [0, 0, 3], R: air(0.3, 0.92, 0.2, { palm: [0, -1, 0.5], fingers: [0, -0.5, 0.8] }), L: air(0.42, -0.7, 0.3) }, "both");
    flight(page, call, 9, 25, 11);
  },
};

export const layup: Recipe = {
  name: "layup", steps: 26, loop: false, travels: true, beats: { leave: 8, release: 11, land: 17 },
  write(page, call) {
    const { rim } = call;
    const side = -1;
    const [startX, startZ] = [side * 0.55, 0.35];
    const goal: V3 = [rim[0] + side * 0.32, rim[1] + 0.1, rim[2] + 0.5];
    page.key(0, {
      hips: [0, 0.88, 0], lift: 0, pelvis: [10, 8, 0], chest: [14, 12, 2], head: [0, 0, 0], footL: page.plant("L", 0.2, 0, 10), footR: page.plant("R", 0.24, 0, 14),
      ball: gripped(-0.3, 0, 0.6), L: onBall(1, 0.1, 0), R: onBall(0.9, -0.3, -0.2),
    });
    page.root = [startX, startZ];
    page.key(3, { hips: [0, 0.8, 0], pelvis: [16, 10, -6], chest: [20, 14, -8], footR: page.plant("R", 0.26, 0.05, 6), footL: flying(0.1, -0.7, -0.45, 30), ball: gripped(-0.5, 0.05, 0.55) }, "out");
    page.root = [startX * 0.55, startZ - 0.4];
    page.key(6, { hips: [0, 0.8, 0], pelvis: [18, 6, 4], chest: [26, 8, 6], footL: page.plant("L", 0.02, 0.1, 0), footR: flying(0.1, -0.66, -0.3, 30), ball: gripped(-0.55, 0.3, 0.5) }, "both");
    page.root = [goal[0] + 0.12, goal[2] + 0.1];
    page.key(8, { hips: [-0.08, 0.99, 0.1], pelvis: [18, 0, 8], chest: [26, -2, 10], head: [0, -4, 6], footR: flying(0.12, -0.35, 0.42, 30, 6, { knee: [0.2, 0.3, 1] }), ball: gripped(-0.72, 0.8, 0.3), L: onBall(1, 0.1, 0), R: onBall(0.9, -0.3, -0.2) }, "in");
    page.key(11, {
      hips: [0, 0.99, 0], pelvis: [16, -4, 8], chest: [24, -6, 14], head: [0, -6, 8], ball: palmed("R"), R: { on: "world", at: [goal[0], goal[1] - 0.3, goal[2]], fingers: [0.15, 0.4, -0.8], palm: [0, 1, 0.1], elbow: [0.4, -1, 0.3], shape: "palm" },
      L: air(0.62, 0.12, 0.3, { shape: "open" }), footR: flying(0.14, -0.42, 0.36, 34, 6, { knee: [0.25, 0.3, 1] }), footL: flying(0.02, -0.98, -0.12, 46),
    }, "out");
    const up = Math.max(0.28, page.liftFor(11, "R", 0.96));
    page.key(8, { lift: 0 }, "in");
    page.key(10, { lift: up * 0.9 }, "out");
    page.key(11, { lift: up }, "out");
    page.key(12, { lift: up * 0.98 }, "both");
    page.key(17, { lift: 0 }, "in");
    page.root = [rim[0] + 0.25, rim[2] + 0.75];
    page.key(13, { R: air(0.12, 0.95, 0.1, { shape: "open", palm: [0, 0.4, 1] }), L: air(0.75, 0.1, 0.2, { shape: "open" }), footR: flying(0.14, -0.7, 0.24, 34) }, "out");
    page.key(17, { hips: [0, 0.92, 0], pelvis: [8, 4, 2], chest: [8, 4, 4], head: [0, 0, 2], footL: page.plant("L", 0.22, 0.02, 14, 16), footR: page.plant("R", 0.24, 0.12, 18, 12), R: air(0.55, 0.5, 0.35, { shape: "open" }), L: air(0.7, -0.2, 0.3, { shape: "open" }) }, "in");
    page.key(19, { hips: [0, 0.76, 0], pelvis: [4, 14, 0], chest: [4, 16, 0], footL: page.plant("L", 0.22, 0.02, 14), footR: page.plant("R", 0.24, 0.12, 18) }, "out");
    page.key(24, { hips: [0, 0.96, 0], pelvis: [0, 0, 2], chest: [0, 0, -2], head: [0, 0, 0], R: air(0.3, -0.88, 0.14), L: air(0.28, -0.9, 0.12) }, "both");
    flight(page, call, 11, 25, 4, 16);
  },
};

export const block: Recipe = {
  name: "block", steps: 18, loop: false, beats: { leave: 5, contact: 8, land: 13 },
  write(page) {
    const wall = { fingers: [0.15, 1, 0], palm: [0, 0, 1], shape: "open", elbow: [1, 0.1, 0.2] } as const;
    page.key(0, { hips: [0, 0.84, 0], lift: 0, pelvis: [0, 10, 0], chest: [0, 14, 0], head: [0, 0, 0], footL: page.plant("L", 0.32, 0, 18), footR: page.plant("R", 0.32, 0, 18), L: air(0.6, 0.1, 0.4, { shape: "open" }), R: air(0.62, 0.16, 0.4, { shape: "open" }) });
    page.key(3, { hips: [0, 0.68, -0.05], pelvis: [0, 20, 0], chest: [0, 26, 0], L: air(0.55, -0.62, -0.2, { shape: "open" }), R: air(0.55, -0.62, -0.2, { shape: "open" }) }, "both");
    page.key(5, { hips: [0, 1, 0], lift: 0, pelvis: [0, 0, 2], chest: [0, -4, 4], footL: page.plant("L", 0.32, 0, 18, 38), footR: page.plant("R", 0.32, 0, 18, 38), L: air(0.5, 0.5, 0.4, wall), R: air(0.45, 0.6, 0.4, wall) }, "in");
    page.key(8, { hips: [0, 1, 0], lift: 0.62, pelvis: [0, -4, 5], chest: [-8, -4, 12], head: [0, -4, 8], footL: flying(0.12, -0.8, -0.35, 40), footR: flying(0.1, -0.93, -0.05, 44), L: air(0.55, 0.66, 0.25, wall), R: air(0.16, 0.98, 0.12, wall) }, "out");
    page.key(10, { lift: 0.6, chest: [6, 2, 8], R: air(0.05, 0.8, 0.56, { ...wall, fingers: [0, 0.4, 0.9], palm: [0, -0.8, 0.6] }) }, "out");
    page.key(13, { lift: 0, hips: [0, 0.95, 0], pelvis: [0, 4, 0], chest: [0, 6, 2], head: [0, 0, 0], footL: page.plant("L", 0.32, 0, 18, 14), footR: page.plant("R", 0.32, 0, 18, 14), R: air(0.7, 0.2, 0.4, { shape: "open" }), L: air(0.75, 0.2, 0.3, { shape: "open" }) }, "in");
    page.key(15, { hips: [0, 0.74, 0], pelvis: [0, 16, 0], chest: [0, 20, 0], footL: page.plant("L", 0.32, 0, 18), footR: page.plant("R", 0.32, 0, 18) }, "out");
    page.key(17, { hips: [0, 0.8, 0], pelvis: [0, 12, 0], chest: [0, 16, 0] }, "both");
  },
};
