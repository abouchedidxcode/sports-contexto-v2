import { air, arm, gripped, leg, loose, onBall, palmed, stood, swing, type HandMore } from "../goals";
import type { Call, Page, Recipe } from "../recipe";
import { carried, driveOutAndBack, wayFor } from "./approach";
import { dropsThrough, fly, kissed } from "./flights";
import { POCKET, RISING, SIDES, THREAT } from "./holds";
import { easy } from "./parts";

/** Those who go all the way and put it in softly. */

const serve = (more: HandMore = {}): HandMore => ({ shape: "palm", palm: [-0.05, 0.95, 0.3], fingers: [-0.35, 0.75, -0.55], still: true, ...more });
const open = (more: HandMore = {}): HandMore => ({ shape: "open", still: true, ...more });

/** Glides on under the hoop, brakes on the far leg with everything he has, and stands up out of it. `x` is where the body is when it lands. Ends 10 steps after the touch. */
function comeDown(page: Page, touch: number, x: number, z: number): void {
  const { leg: long } = page;
  const right = x - 0.42 * long;
  page.from(x, z).head(0);
  page.key(touch - 1, { footR: leg([0.42, -0.84, 0.34], [0.3, -0.94, 0.1], 30), footL: leg([0.36, -0.92, -0.1], [0.5, -0.7, -0.5], 40) }, "both");
  page.key(touch, {
    hips: [-0.08, 0.92, 0], lift: 0, pelvis: [-24, 6, 4], chest: [-20, 8, 6], head: [-12, -6, 3], footR: stood(right, z, 36, 24), footL: leg([0.5, -0.82, 0.05], [0.62, -0.62, -0.46], 38),
    R: arm([0.5, 0.5, 0.5], [0.35, 0.85, 0.35], open({ shape: "relaxed" })), L: arm([0.86, -0.1, 0.25], [0.85, 0.2, 0.4], open()),
  }, "in");
  page.key(touch + 1, { footL: stood(0.42 * long, 0.13 * long, 42, 34), footR: stood(right, z, 36, 6) }, "both");
  page.key(touch + 2, {
    hips: [-0.2, 0.68, 0], pelvis: [-12, 18, -2], chest: [-8, 25, -10], head: [-6, 0, -5], footR: stood(right, z, 36), footL: stood(0.42 * long, 0.13 * long, 42, 26),
    R: arm([0.68, -0.6, 0.4], [0.3, -0.25, 0.9], open({ shape: "relaxed" })), L: arm([0.88, 0.12, -0.1], [0.92, 0.1, 0.2], open()),
  }, "out");
  page.key(touch + 4, { hips: [0.14, 0.86, 0], pelvis: [-10, 9, 2], chest: [2, 11, -3], head: [-2, -2, 0], footL: easy.footL, L: arm(swing(-6, 34), swing(18, 14)), R: arm(swing(4, 26), swing(36, 10)) }, "both");
  page.stay(touch + 4, "footR", 32);
  page.from(0, 0);
  page.key(touch + 6, { hips: [0.05, 0.95, 0], pelvis: [-12, 2, 5], chest: [12, 0, -4], head: [2, -4, 1], footR: leg(swing(10, 12), swing(-22, 6), 14) }, "both");
  page.key(touch + 8, { footR: easy.footR }, "in");
  page.key(touch + 9, easy, "both");
}

/**
 * From the last step to the ball leaving the hand: knee up, arm long, the ball lies on the fingers like on a tray. He jumps as high as it takes to
 * put it over the ring, and at least `low`.
 */
function softly(page: Page, { rim }: Call, { from, z, leave, release, low, hand = serve }: { from: number; z: number; leave: number; release: number; low: number; hand?: (more?: HandMore) => HandMore }): void {
  const to = rim[0] + 0.12 + page.arm * 0.44;
  const way = (share: number): void => { page.from(from + (to - from) * share, z + (rim[2] + 0.42 - z) * share); };
  way(0.34);
  page.key(leave + 1, {
    hips: [0, 1, 0], pelvis: [-34, -4, 8], chest: [-28, -5, 9], head: [-15, -9, 5], ball: palmed("R"), R: arm([0.55, 0.35, 0.65], [0.3, 0.92, 0.2], hand()), L: arm([0.55, 0.25, 0.75], [0.1, 0.7, 0.7], open()),
    footL: leg(swing(-16, 3), swing(-38), 46), footR: leg(swing(94, 10), swing(6), 18),
  }, "out");
  way(0.72);
  page.key(release - 1, {
    hips: [0, 1, 0], pelvis: [-32, -6, 12], chest: [-24, -7, 15], head: [-15, -10, 8], R: arm([0.42, 0.88, 0.2], [0.4, 0.9, 0], hand()), L: arm([0.85, -0.1, 0.45], [0.7, 0.1, 0.65], open()),
    footL: leg(swing(-20, 4), swing(-58), 48), footR: leg(swing(78, 12), swing(-14), 26),
  }, "out");
  way(1);
  page.key(release, { pelvis: [-30, -5, 13], chest: [-22, -6, 17], R: arm([0.38, 0.92, 0.1], [0.36, 0.93, 0], hand({ fingers: [-0.15, 0.95, -0.3] })), footL: leg(swing(-14, 5), swing(-60), 46), footR: leg(swing(60, 12), swing(-26), 30) }, "out");
  page.key(release + 1, { R: arm([0.36, 0.93, 0.1], [0.3, 0.95, 0], open({ fingers: [-0.5, 0.75, 0.2], palm: [-0.6, 0.3, 0.7] })) }, "out");
  page.key(release, { lift: 0 });
  const peak = Math.max(low, rim[1] + 0.12 - page.palmAt(release, "R")[1]);
  for (let step = leave; step <= release; step++) page.key(step, { lift: peak * (1 - (1 - (step - leave) / (release - leave)) ** 2) }, "even");
}

/** Past everybody, under the hoop, and the ball rolls off the fingers so softly that the net hardly notices. */
export const fingerRoll: Recipe = {
  name: "fingerRoll", still: 13, steps: 32, loop: false, travels: true, beats: { leave: 10, release: 14, land: 19 },
  write(page, call) {
    const { rim } = call;
    const { leg: long } = page;
    const way = wayFor(page);
    driveOutAndBack(page, way);
    page.from(way.off - 0.24 * long, way.z);
    page.key(10, { hips: [0, 1, 0], pelvis: [-34, -2, 6], chest: [-28, -4, 7], head: [-14, -8, 4], footL: stood(way.off, way.z, 8, 52), footR: leg(swing(98, 8), swing(12), 14), ball: gripped(-0.7, 0.8, 0.5), ...RISING }, "in");
    softly(page, call, { from: way.off - 0.24 * long, z: way.z, leave: 10, release: 14, low: 0.3 + long * 0.1 });
    comeDown(page, 19, rim[0] - 0.1, 0.02);
    const top = page.ballAt(14);
    fly(page, 14, top, 19, [rim[0], rim[1] + 0.1, rim[2]], 34);
    dropsThrough(page, rim, 19, 31);
  },
};

/** The first thing anybody learns: left foot, right knee, right hand, and the corner of the square. */
export const layup: Recipe = {
  name: "layup", still: 13, steps: 32, loop: false, travels: true, beats: { leave: 10, release: 14, land: 19 },
  write(page, call) {
    const { rim } = call;
    const { leg: long } = page;
    const way = wayFor(page);
    driveOutAndBack(page, way);
    page.from(way.off - 0.24 * long, way.z);
    page.key(10, { hips: [0, 1, 0], pelvis: [-34, -2, 6], chest: [-28, -4, 7], head: [-14, -8, 4], footL: stood(way.off, way.z, 8, 52), footR: leg(swing(98, 8), swing(12), 14), ball: gripped(-0.7, 0.8, 0.5), ...RISING }, "in");
    softly(page, call, { from: way.off - 0.24 * long, z: way.z, leave: 10, release: 14, low: 0.28 + long * 0.1, hand: (more) => ({ shape: "palm", palm: [-0.1, 0.35, -1], fingers: [-0.1, 0.95, -0.25], still: true, ...more }) });
    comeDown(page, 19, rim[0] - 0.08, 0.02);
    kissed(page, call, 14, 17, 20, 31, 0.24, 0.44);
  },
};

/** One long step to one side, one longer step to the other, and the man who was in front of him guards the air. */
export const euroStep: Recipe = {
  name: "euroStep", like: "layup", still: 13, steps: 34, loop: false, travels: true, beats: { leave: 11, release: 14, land: 19 },
  write(page, call) {
    const { rim } = call;
    const { leg: long } = page;
    const [first, left, right] = [0.66 * long, -0.3 * long, 1.12 * long];
    const z = 0.05;
    page.from(0, 0).head(0);
    page.key(0, { hips: [0, 0.82, -0.02], pelvis: [-6, 14, 2], chest: [-14, 17, 4], head: [-8, -5, 0], footL: stood(0.34 * long, 0.02, 16), footR: stood(-0.34 * long, -0.04, 20), ball: gripped(-0.36, -0.08, 0.62), ...THREAT });
    page.key(1, { hips: [-0.14, 0.77, 0], pelvis: [-10, 17, -3], chest: [-20, 21, -8], head: [-12, -4, -5], footL: stood(0.34 * long, 0.02, 16, 16), ball: gripped(-0.5, -0.3, 0.5), ...POCKET }, "out");
    page.from(first * 0.6, z).head(66);
    page.key(2, { hips: [0, 0.78, 0], pelvis: [20, 17, 7], chest: [16, 21, 13], head: [4, -3, 5], footR: stood(-0.34 * long, -0.04, 8, 34), footL: leg(swing(46, 6), swing(-4), 10), ball: palmed("L"), L: arm([0.5, -0.8, 0.45], [0.35, -0.45, 0.9], { palm: [0, -1, 0], shape: "palm" }), R: air(0.5, -0.4, -0.35) }, "in");
    page.from(first, z).head(30);
    page.key(3, { hips: [0, 0.72, 0], pelvis: [16, 18, 4], chest: [14, 24, 8], head: [4, -3, 4], footL: stood(first + 0.08 * long, z + 0.1, 20), footR: leg([0.42, -0.86, -0.1], [0.35, -0.7, -0.6], 28), ball: loose([first + 0.42 * long, 0.23, 0.42]), L: arm([0.5, -0.76, 0.42], [0.25, -0.74, 0.6], { palm: [0, -1, 0], shape: "open" }), R: air(0.4, -0.5, 0.45) }, "even");
    /* One: a great step to the left, ball and shoulders go with it. Everybody believes it. */
    page.from(first * 0.5, z).head(0);
    page.key(5, { hips: [0, 0.8, 0], pelvis: [-8, 14, -7], chest: [-18, 18, -14], head: [-12, -5, -7], footL: stood(first + 0.08 * long, z + 0.1, 20, 42), footR: leg([0.62, -0.62, 0.35], [0.5, -0.84, 0.15], 6), ball: gripped(-0.35, -0.25, 0.6), ...POCKET }, "in");
    page.from(left + 0.36 * long, z);
    page.key(6, { hips: [0, 0.68, 0], pelvis: [-10, 18, -6], chest: [-24, 22, -17], head: [-15, -4, -9], footR: stood(left, 0, 26), footL: stood(first + 0.08 * long, z + 0.1, 12, 52), ball: gripped(-0.72, -0.2, 0.42) }, "out");
    /* Two: off that foot, all the way back, the ball low past everybody's knees. */
    page.from((left + right) * 0.5, z);
    page.key(8, { hips: [0, 0.94, 0], lift: 0.1, pelvis: [8, 6, 9], chest: [6, 6, 13], head: [6, -6, 8], footR: leg([0.5, -0.8, -0.1], [0.42, -0.86, -0.2], 46), footL: leg([0.72, -0.55, 0.3], [0.5, -0.86, 0.1], 8), ball: gripped(0.14, -0.55, 0.7), ...SIDES }, "both");
    page.from(right - 0.3 * long, z).head(-30);
    page.key(9, { hips: [0, 0.72, 0], lift: 0, pelvis: [-14, 16, 4], chest: [-6, 18, 8], head: [-6, -6, 6], footL: stood(right, z + 0.06, 24), footR: leg([0.3, -0.92, -0.1], [0.2, -0.75, -0.6], 30), ball: gripped(0.1, 0.1, 0.6) }, "in");
    page.from(right - 0.2 * long, z).head(-60);
    page.key(11, { hips: [0, 1, 0], pelvis: [-32, -2, 6], chest: [-28, -4, 7], head: [-14, -9, 4], footL: stood(right, z + 0.06, 24, 50), footR: leg(swing(96, 8), swing(10), 14), ball: gripped(-0.7, 0.8, 0.5), ...RISING }, "in");
    softly(page, call, { from: right - 0.2 * long, z, leave: 11, release: 14, low: 0.24 + long * 0.1 });
    comeDown(page, 19, rim[0] - 0.08, 0.02);
    kissed(page, call, 14, 17, 20, 33, 0.18, 0.42);
  },
};

/** He waits in his stance as if he were asleep, a pass flies by, and it does not arrive. Two dribbles later it is two points. */
export const steal: Recipe = {
  name: "steal", like: "layup", still: 4, steps: 36, loop: false, travels: true, beats: { contact: 4, leave: 13, release: 16, land: 20 },
  write(page, call) {
    const { rim } = call;
    const { leg: long } = page;
    const wide = { shape: "open", palm: [0.1, 0.3, 1], still: true } as const;
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [0, 0.66, -0.08], pelvis: [6, 25, 2], chest: [12, 31, 5], head: [8, -2, 4], footL: stood(0.54 * long, 0.12, 32), footR: stood(-0.54 * long, -0.06, 36, 8),
      L: arm([0.72, -0.62, 0.35], [0.78, -0.12, 0.62], wide), R: arm([0.82, -0.55, 0.05], [0.72, -0.62, 0.3], wide), ball: null,
    });
    /* He has seen it a second before the man who throws it. */
    page.key(2, { hips: [0.02, 0.62, -0.04], pelvis: [14, 26, 6], chest: [22, 30, 13], head: [16, -4, 8], footR: stood(-0.54 * long, -0.06, 20, 32) }, "out");
    page.stay(2, "footL", 22, 10);
    page.key(3, { footL: leg([0.62, -0.06, 0.78], [0.42, -0.9, 0.1], 12) }, "in");
    const reach = 0.72 * long;
    page.from(reach * 0.6, 0.04).head(56);
    page.key(4, {
      hips: [0.02, 0.8, 0], pelvis: [30, 14, 10], chest: [24, 12, 22], head: [18, -6, 12], footR: stood(-0.54 * long, -0.06, 10, 52), footL: leg([0.1, -0.7, 0.7], [0, -0.9, 0.3], 10),
      L: arm([0.92, 0.3, 0.3], [0.95, 0.2, 0.2], { shape: "open", palm: [0.9, 0, 0.4], fingers: [0.4, 0.9, 0], still: true }), R: arm([0.7, -0.5, -0.3], [0.7, -0.5, 0.2], wide),
    }, "in");
    const off = page.pose(4);
    const hand = [off.rig.at.wristL[0] + off.shift.x + 0.3, off.rig.at.wristL[1] + 0.1, off.rig.at.wristL[2] + off.shift.z + 0.08] as const;
    page.key(1, { ball: loose([hand[0] + 2.1, hand[1] + 0.12, hand[2]], 90) });
    fly(page, 1, [hand[0] + 2.1, hand[1] + 0.12, hand[2]], 4, hand, -30, 90);
    /* Knocked down in front of him, and it is his. */
    page.from(reach, 0.06).head(34);
    page.key(6, { hips: [0, 0.76, 0], pelvis: [22, 18, 5], chest: [18, 24, 10], head: [8, -3, 5], footL: stood(reach + 0.2 * long, 0.12, 6), footR: leg(swing(-14, 6), swing(-58), 32), L: arm([0.62, -0.68, 0.4], [0.45, -0.7, 0.55], { shape: "open", palm: [0, -1, 0] }), R: air(0.4, -0.45, 0.5) }, "out");
    fly(page, 4, hand, 6, [reach + 0.5 * long, 0.23, 0.44], 20);
    page.from(reach + 0.28 * long, 0.08).head(-30);
    page.stay(7, "footL", 34);
    page.key(8, { hips: [0, 0.72, 0], pelvis: [-4, 18, -5], chest: [-10, 24, -10], head: [-10, -5, -5], footR: stood(reach + 0.62 * long, 0.04, 22), footL: leg([0.34, -0.86, -0.05], [0.4, -0.7, -0.6], 24), ball: palmed("L"), L: arm([0.5, -0.8, 0.35], [0.2, -0.45, 0.85], { palm: [-0.2, -1, 0], shape: "palm" }), R: air(0.3, -0.6, 0.5) }, "even");
    const start = reach + 0.02;
    page.from(start + 0.36 * long, 0.08).head(-60);
    page.key(10, { hips: [0, 0.77, 0], pelvis: [-30, 17, -7], chest: [-26, 22, -12], head: [-15, -7, -5], footR: stood(reach + 0.62 * long, 0.04, 30, 44), footL: leg(swing(50, 5), swing(8), 0), ball: gripped(-0.5, -0.35, 0.55), ...carried(-0.2) }, "even");
    page.from(start + 0.17 * long, 0.08);
    page.key(11, { hips: [0, 0.75, 0], pelvis: [-34, 10, -3], chest: [-28, 14, -6], footL: stood(start, 0.08, 8, -8), footR: leg(swing(-18, 5), swing(-60), 34), ball: gripped(-0.6, -0.1, 0.5), ...carried(0) }, "even");
    page.key(12, { ball: gripped(-0.66, 0.35, 0.5), ...carried(0.5) }, "even");
    page.from(start - 0.2 * long, 0.08);
    page.key(13, { hips: [0, 1, 0], pelvis: [-34, -2, 6], chest: [-28, -4, 7], head: [-14, -8, 4], footL: stood(start, 0.08, 8, 52), footR: leg(swing(96, 8), swing(12), 14), ball: gripped(-0.7, 0.8, 0.5), ...RISING }, "in");
    softly(page, call, { from: start - 0.2 * long, z: 0.08, leave: 13, release: 16, low: 0.24 + long * 0.12 });
    comeDown(page, 20, rim[0] - 0.08, 0.02);
    kissed(page, call, 16, 18, 21, 35, 0.2, 0.44);
  },
};
