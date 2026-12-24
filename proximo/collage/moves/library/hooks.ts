import { arm, gripped, leg, palmed, plant, stood, swing, dangle, type HandMore } from "../goals";
import type { Recipe } from "../recipe";
import { easy } from "./parts";
import { shotAtRim } from "./flights";
import { SIDES, THREAT } from "./holds";

const ball = (more: HandMore = {}): HandMore => ({ shape: "palm", still: true, ...more });
const shield = (more: HandMore = {}): HandMore => ({ shape: "relaxed", still: true, ...more });

/**
 * The sky hook. He stands with his back to the basket, looks over his shoulder, steps away from the crowd and goes up off the left foot. The arm
 * draws a quarter of a circle, straight as a mast, and the ball rolls off the fingertips at the very top. He is on his way back before it drops.
 */
export const hook: Recipe = {
  name: "hook", still: 11, steps: 34, loop: false, travels: true, beats: { leave: 9, release: 12, land: 16 },
  write(page, call) {
    const { leg: long } = page;
    const x = -(0.22 + 0.62 * long);
    const [right, left] = [x - 0.3 * long, x + 0.02];
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [0, 0.84, -0.03], pelvis: [2, 14, 0], chest: [0, 18, 0], head: [4, -2, 0], footL: plant(0.4, 0, 20), footR: plant(0.42, 0.02, 22),
      ball: gripped(-0.12, 0.05, 0.6), ...SIDES,
    });
    /* Eyes to the rim, shoulder to the wrong side. */
    page.key(2, { hips: [0.14, 0.78, -0.02], pelvis: [10, 16, 6], chest: [20, 18, 12], head: [18, -8, 8], footR: plant(0.42, 0.02, 22, 14), ball: gripped(0.2, 0.05, 0.55) }, "out");
    page.from(x * 0.24, 0.02);
    page.key(3, { hips: [0, 0.77, 0], pelvis: [0, 17, -4], chest: [4, 19, -4], head: [14, -6, 2], footR: leg([0.66, -0.42, 0.55], [0.56, -0.82, 0.1], 8), ball: gripped(-0.1, -0.1, 0.55) }, "in");
    page.stay(3, "footL", 30, 10);
    page.from(x * 0.74, 0.06);
    page.key(4, { hips: [0, 0.75, 0], pelvis: [-6, 17, -8], chest: [-6, 18, -10], footR: stood(right, 0.05, 26, -8), footL: leg([0.66, -0.74, 0], [0.6, -0.78, -0.2], 36) }, "even");
    page.from(x, 0.1);
    page.key(5, {
      hips: [0.02, 0.79, 0], pelvis: [-6, 16, -8], chest: [-6, 16, -10], head: [12, -6, -2], footR: stood(right, 0.05, 26), footL: leg([0.35, -0.85, 0.35], [0.4, -0.8, -0.45], 26),
      ball: gripped(-0.3, -0.25, 0.5), ...THREAT,
    }, "out");
    page.key(6, {
      hips: [0.04, 0.8, 0.02], pelvis: [4, 12, -2], chest: [6, 10, -6], head: [14, -8, 2], footL: stood(left, 0.22, 24, -8), footR: stood(right, 0.05, 26, 24),
      ball: palmed("R"), R: arm([0.72, -0.68, 0.1], [0.62, -0.76, 0.2], ball({ palm: [-0.4, 0.5, 1] })), L: arm([0.75, 0.05, 0.5], [0.2, 0.55, 0.75], shield()),
    }, "both");
    page.key(7, {
      hips: [0.02, 0.86, 0.04], pelvis: [8, 6, 4], chest: [10, 4, 4], head: [16, -9, 4], footL: stood(left, 0.22, 24), footR: leg([0.3, -0.72, 0.62], [0.1, -0.9, -0.35], 18),
      R: arm([0.92, -0.38, 0.05], [0.93, -0.35, 0.05], ball({ palm: [-0.1, 0.8, 0.6] })), L: arm([0.82, 0.28, 0.4], [0.1, 0.75, 0.55], shield()),
    }, "even");
    page.key(8, {
      hips: [0.02, 0.96, 0.04], lift: 0, pelvis: [10, 0, 8], chest: [14, -2, 10], head: [18, -10, 5], footL: stood(left, 0.22, 24, 26), footR: leg([0.42, -0.1, 0.9], [0.15, -0.98, 0], 14),
      R: arm([0.99, 0.02, 0], [0.99, 0.06, 0], ball({ palm: [0, 1, 0.4] })), L: arm([0.85, 0.34, 0.35], [-0.05, 0.85, 0.5], shield()),
    }, "even");
    page.key(9, {
      hips: [0.02, 1, 0.04], pelvis: [10, -2, 9], chest: [15, -4, 13], head: [18, -10, 7], footL: stood(left, 0.22, 24, 52), footR: leg([0.42, 0.14, 0.88], [0.2, -0.97, -0.05], 18),
      R: arm([0.86, 0.5, 0], [0.85, 0.53, 0], ball({ palm: [0.1, 0.9, 0.4] })), L: arm([0.86, 0.36, 0.3], [-0.1, 0.9, 0.42], shield()),
    }, "even");
    page.from(x + 0.06, 0.08);
    page.key(10, { hips: [0.02, 1, 0], lift: 0.22, chest: [14, -4, 14], footL: leg(swing(-4, 3), swing(-16, 0), 46), R: arm([0.6, 0.8, 0], [0.58, 0.81, 0], ball({ palm: [0.1, 0.8, 0.5] })) }, "even");
    page.key(11, { lift: 0.34, footR: leg([0.42, 0.02, 0.9], [0.2, -0.95, -0.2], 24), footL: leg(swing(-6, 3), swing(-24, 0), 46), R: arm([0.36, 0.93, 0], [0.33, 0.94, 0], ball({ palm: [0, 0.7, 0.6] })) }, "even");
    page.key(12, { lift: 0.38, pelvis: [8, -2, 7], chest: [12, -4, 12], head: [18, -12, 6], R: arm([0.2, 0.98, 0], [0.12, 0.99, 0], ball({ palm: [-0.4, 0.5, 0.6] })) }, "out");
    /* The wrist goes on without the ball. */
    page.key(13, { lift: 0.34, R: arm([0.18, 0.98, 0], [0.04, 0.99, 0], { still: true, fingers: [-0.8, 0.5, 0.1], palm: [-0.5, -0.8, 0.2], shape: "relaxed" }), footR: leg([0.35, -0.5, 0.75], [0.2, -0.95, -0.2], 28), L: arm([0.85, 0.1, 0.45], [0.3, 0.6, 0.7], shield()) }, "out");
    page.key(16, {
      hips: [0.04, 0.94, 0], lift: 0, pelvis: [8, 4, 4], chest: [10, 2, 8], head: [18, -9, 5], footL: stood(left + 0.1, 0.24, 20, 16), footR: leg([0.25, -0.88, 0.4], [0.15, -0.96, -0.2], 18),
      R: arm([0.2, 0.96, 0.05], [0.02, 0.98, 0.1], { still: true, fingers: [-0.8, 0.1, 0.4], palm: [-0.3, -0.9, 0], shape: "relaxed" }), L: arm([0.75, -0.35, 0.5], [0.35, 0.2, 0.9], shield()),
    }, "in");
    page.key(18, { hips: [-0.02, 0.8, 0], pelvis: [6, 14, 2], chest: [8, 14, 6], footL: stood(left + 0.1, 0.24, 20), footR: stood(right + 0.24, 0.08, 24, 6) }, "out");
    /* Three quiet steps home, looking up at it, the arm still in the air. */
    const back = (share: number): number => x * (1 - share);
    page.stay(19, "footR", 26);
    page.from(back(0.35), 0.12).head(58);
    page.key(20, { hips: [0, 0.92, 0], pelvis: [22, 6, 2], chest: [16, 4, 5], head: [14, -8, 5], footL: stood(left + 0.1, 0.24, -30, 12), footR: leg(swing(24, 6), swing(-34), 12), R: arm([0.3, 0.9, 0.1], [0.05, 0.9, 0.35], { still: true, fingers: [-0.4, -0.2, 0.8], shape: "relaxed" }) }, "both");
    page.from(back(0.6), 0.1);
    page.key(22, { hips: [0, 0.92, 0], footR: stood(back(0.72) + 0.02, 0.06, -20, -8) }, "both");
    page.stay(22, "footL", 34);
    page.from(back(0.76), 0.1);
    page.key(24, { hips: [0, 0.95, 0], pelvis: [22, 4, -2], chest: [12, 2, 2], footR: stood(back(0.72) + 0.02, 0.06, -20), footL: leg(swing(14, 4), swing(-36), 12), L: dangle(-12, 16, 26), R: arm([0.5, 0.45, 0.35], [0.1, 0.7, 0.65], { still: true, shape: "relaxed" }) }, "both");
    page.from(0, 0).head(0);
    page.key(26, { hips: [0.12, 0.945, 0], pelvis: [6, 1, 5], chest: [4, -2, -3], head: [6, -5, 3], footL: easy.footL, footR: stood(back(0.72) + 0.02, 0.06, 0, 32), R: arm([0.6, -0.5, 0.35], [0.3, 0.3, 0.85], { still: true, shape: "relaxed" }) }, "both");
    page.key(29, { footR: easy.footR }, "both");
    page.key(30, easy, "both");
    shotAtRim(page, call, 12, 33, 11, 30);
  },
};
