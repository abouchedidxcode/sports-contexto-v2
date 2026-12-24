import { BOARD_Z } from "../../contract";
import { air, arm, dangle, gripped, leg, loose, palmed, stood, swing, type HandMore } from "../goals";
import type { Recipe } from "../recipe";
import { BALL_RADIUS } from "../bones";
import { GRAVITY, leap, STEP, thrownDown } from "./flights";
import { onRim, overRim, POCKET, THREAT } from "./holds";
import { landing } from "./parts";

const open = (more: HandMore = {}): HandMore => ({ shape: "open", still: true, ...more });

/** He throws the ball at the glass, waits until it comes back and only then remembers to jump. */
export const offTheGlass: Recipe = {
  name: "offTheGlass", like: "tomahawk", still: 17, steps: 35, loop: false, travels: true, beats: { release: 6, leave: 12, contact: 17, slam: 20, land: 27 },
  write(page, { rim }) {
    const { leg: long, bones } = page;
    const z = 0.05;
    const [toss, off] = [0.2 + 0.5 * long, 0.3 + 0.62 * long];
    const end = rim[0] + 0.1 + bones.shoulders * 0.5 + page.arm * 0.66;
    const deep = rim[2] + 0.55;
    page.key(0, {
      hips: [0, 0.86, -0.02], pelvis: [-10, 9, 3], chest: [-20, 11, 5], head: [-14, -8, 0], footL: stood(0.32 * long, 0.02, 20), footR: stood(-0.32 * long, -0.04, 22),
      ball: gripped(-0.32, -0.12, 0.62), ...THREAT,
    });
    /* A slow step to the side, the ball swings back in one hand like a bowling ball. */
    page.from(toss * 0.5, z).head(40);
    page.key(2, { hips: [0, 0.85, 0], pelvis: [14, 12, 5], chest: [4, 14, 8], head: [-10, -9, 2], footR: stood(-0.32 * long, -0.04, 10, 26), footL: leg(swing(34, 8), swing(-2), 10), ball: gripped(-0.5, -0.42, 0.5), ...POCKET }, "both");
    page.from(toss, z).head(-10);
    page.key(4, {
      hips: [-0.02, 0.76, -0.03], pelvis: [-10, 18, -5], chest: [-24, 22, -8], head: [-18, -10, -6], footL: stood(toss + 0.24 * long, z + 0.02, 24), footR: leg([0.45, -0.86, 0.1], [0.4, -0.86, -0.3], 24),
      ball: palmed("R"), R: arm([0.55, -0.78, -0.3], [0.6, -0.78, -0.1], { shape: "palm", palm: [-0.2, 0.35, 1], still: true }), L: air(0.7, -0.35, 0.45, open()),
    }, "both");
    page.key(6, {
      hips: [-0.03, 0.97, 0], pelvis: [-18, 2, 4], chest: [-28, -3, 6], head: [-18, -13, 2], footR: stood(toss - 0.36 * long, z - 0.02, 24, 28), footL: stood(toss + 0.24 * long, z + 0.02, 24, 12),
      R: arm([0.62, 0.5, 0.6], [0.5, 0.78, 0.35], { shape: "palm", palm: [-0.15, 0.9, 0.4], still: true }), L: arm([0.75, -0.55, 0.3], [0.7, -0.3, 0.6], open()),
    }, "in");
    /* The ball: off the fingers, off the glass, back out over the front of the rim. */
    page.key(7, { R: arm([0.55, 0.72, 0.45], [0.4, 0.9, 0.1], open({ palm: [-0.2, 0.6, 0.8] })) }, "out");
    page.key(9, { hips: [-0.02, 0.92, 0], pelvis: [-18, 4, 0], chest: [-26, 3, 0], footR: stood(toss - 0.36 * long, z - 0.02, 24), footL: stood(toss + 0.24 * long, z + 0.02, 24, 24), R: air(0.55, -0.1, 0.5, open()), L: air(0.55, -0.4, 0.45, open()) }, "both");
    page.from(off, z).head(-40);
    page.key(11, {
      hips: [0.02, 0.66, -0.06], pelvis: [-26, 20, -2], chest: [-26, 28, -4], head: [-16, -12, -4], footL: stood(off + 0.2 * long, z + 0.06, 6), footR: stood(toss - 0.36 * long, z - 0.02, 10, 8),
      R: arm([0.5, -0.75, -0.55], [0.5, -0.8, -0.1], open()), L: arm([0.5, -0.75, -0.55], [0.5, -0.8, 0], open()),
    }, "both");
    page.from(off - 0.06, z);
    page.key(12, {
      hips: [0, 1, 0], pelvis: [-26, -2, 5], chest: [-26, -5, 6], head: [-16, -13, 2], footL: stood(off + 0.2 * long, z + 0.06, 6, 50), footR: stood(toss - 0.36 * long, z - 0.02, 10, 50),
      R: arm([0.45, 0.05, 0.88], [0.35, 0.6, 0.7], open()), L: arm([0.5, -0.1, 0.85], [0.42, 0.4, 0.8], open()),
    }, "in");
    const way = (share: number): void => { page.from(off - 0.06 + (end - off + 0.06) * share, z + (deep - z) * share); };
    way(0.3);
    page.key(14, { hips: [0, 1, 0], pelvis: [-28, -5, 9], chest: [-24, -8, 12], footL: leg(swing(-10, 6), swing(-56), 46), footR: leg(swing(54, 12), swing(-28), 28), R: arm([0.5, 0.82, 0.1], [0.42, 0.9, 0], open({ palm: [-0.2, 0.2, 1] })), L: arm([0.9, 0.1, 0.4], [0.8, 0.45, 0.4], open()) }, "out");
    way(0.62);
    page.key(17, {
      hips: [0, 1, 0], pelvis: [-28, -6, 11], chest: [-22, -9, 15], head: [-14, -10, 8], footL: leg(swing(-16, 8), swing(-80), 48), footR: leg(swing(58, 14), swing(-40), 32),
      ball: palmed("R"), R: arm([0.46, 0.88, 0], [0.4, 0.92, -0.05], { shape: "palm", palm: [-0.1, 0.25, 1], still: true }), L: arm([0.92, 0, 0.35], [0.85, 0.25, 0.45], open()),
    }, "both");
    way(0.84);
    page.key(19, { hips: [0, 1, 0], pelvis: [-28, -4, 10], chest: [-22, -8, 14], R: arm([0.52, 0.85, -0.1], [-0.1, 0.9, -0.4], { shape: "palm", palm: [0, 0.2, 1], still: true, behind: true }), footL: leg(swing(-8, 8), swing(-86), 46), footR: leg(swing(60, 14), swing(-44), 34) }, "both");
    page.from(end, deep);
    page.key(20, {
      hips: [0, 0.98, 0], pelvis: [-20, 14, -2], chest: [-22, 18, -10], head: [-16, 4, -8], R: overRim(rim, 0.06), L: arm([0.9, -0.35, 0.3], [0.8, 0.1, 0.5], open({ shape: "fist" })),
      footL: leg(swing(34, 8), swing(-30), 34), footR: leg(swing(56, 12), swing(-20), 30),
    }, "in");
    const low = Math.max(0.05, page.liftFor(20, "R", 0.9));
    leap(page, 12, 17, 18.5, 20, low, low + 0.36 + page.arm * 0.14);
    const under = rim[0] + 0.2 + bones.shoulders * 0.4;
    page.from(under, deep);
    page.key(22, { hips: [0.12, 0.98, 0], pelvis: [-14, -6, -14], chest: [-16, 0, -6], head: [-10, 2, -4], R: onRim(rim, 0.16, 0.1), L: dangle(10, 34, 20), footL: leg(swing(30, 16), swing(-22), 34), footR: leg(swing(48, 14), swing(-34), 34) }, "out");
    const hangs = Math.max(0.04, page.liftFor(22, "R", 0.94));
    page.key(22, { lift: hangs }, "out");
    page.key(24, { hips: [-0.1, 0.98, 0], lift: hangs - 0.02, pelvis: [-8, 6, 12], chest: [-10, 4, 4], R: onRim(rim, 0.16, 0.1), footL: leg(swing(4, 10), swing(-24), 34), footR: leg(swing(10, 10), swing(-38), 38) }, "both");
    landing(page, { x: under, z: deep + 0.05, touch: 27 });
    /* Now that everybody knows where he is, the ball's own way can be worked out. */
    const from = page.ballAt(6);
    const meet = page.palmAt(17, "R");
    const glass = [rim[0] + 0.16, rim[1] + 0.92, rim[2] + BOARD_Z + BALL_RADIUS] as const;
    const fly = (start: number, a: readonly [number, number, number], stop: number, b: readonly [number, number, number], spin: number): void => {
      const time = (stop - start) * STEP;
      const up = (b[1] - a[1]) / time + 0.5 * GRAVITY * time;
      for (let step = start + 1; step < stop + (stop === 17 ? 0 : 1); step++) {
        const t = (step - start) * STEP;
        page.key(step, { ball: loose([a[0] + ((b[0] - a[0]) * t) / time, a[1] + up * t - 0.5 * GRAVITY * t * t, a[2] + ((b[2] - a[2]) * t) / time], spin * (step - start)) }, "even");
      }
    };
    fly(6, from, 11, glass, -22);
    fly(11, glass, 17, meet, 26);
    page.key(16, { R: arm([0.46, 0.88, 0.05], [0.4, 0.92, 0], open({ palm: [-0.2, 0.3, 1] })) }, "both");
    thrownDown(page, rim, 21, 34);
  },
};
