import { RIM_RADIUS } from "../../contract";
import { arm, flying, gripped, leg, loose, palmed, stood, swing, type HandMore } from "../goals";
import type { Recipe } from "../recipe";
import { driveOutAndBack, wayFor } from "./approach";
import { takeOff, throwDown } from "./fliers";
import { leap, thrownDown } from "./flights";
import { onRim, overRim, POCKET, RISING, SIDES } from "./holds";
import { landing } from "./parts";

/** Dunks of people the hoop is afraid of, and two of people who hardly notice that it is there. */

const ball = (more: HandMore = {}): HandMore => ({ shape: "palm", palm: [0, 0.2, 1], still: true, ...more });
const open = (more: HandMore = {}): HandMore => ({ shape: "open", still: true, ...more });

/** One dribble with both hands that shakes the floor, two feet, two hands, and then the whole weight stays on the iron for a while. */
export const slam: Recipe = {
  name: "slam", still: 11, steps: 36, loop: false, travels: true, beats: { leave: 8, slam: 13, land: 27 },
  write(page, { rim }) {
    const { leg: long, bones } = page;
    const [x, deep] = [rim[0], rim[2] + RIM_RADIUS + 0.1 + bones.mass * 0.06];
    const [left, right] = [[x + 0.4 * long, deep + 0.06], [x - 0.4 * long, deep]] as const;
    page.from(0, 0).head(0);
    page.key(0, {
      hips: [-0.06, 0.82, -0.02], pelvis: [-14, 14, 3], chest: [-26, 20, 6], head: [-8, -2, 0], shrug: [6, 6], footL: stood(0.36 * long, 0.1, 16), footR: stood(-0.44 * long, -0.04, 30),
      ball: gripped(-0.34, -0.1, 0.6), ...SIDES,
    });
    /* Both hands put it through the floor. */
    page.key(1, { hips: [-0.08, 0.74, 0], chest: [-28, 32, 2], pelvis: [-14, 22, 1], ball: gripped(-0.4, -0.55, 0.66) }, "in");
    page.key(2, { ball: loose([-0.42 * long, 0.23, 0.42]) }, "even");
    page.key(3, { hips: [0, 0.76, -0.08], pelvis: [2, 20, -3], chest: [-6, 28, -5], head: [0, -2, -2], ball: gripped(-0.24, -0.5, 0.66), ...SIDES }, "both");
    /* Backs in: one heavy step, the other foot comes along, and the floor gives a little. */
    page.from(x, deep * 0.6);
    page.key(4, { hips: [0, 0.74, 0], footL: stood(...left, 22, 0), footR: stood(-0.44 * long, -0.04, 30, 24) }, "in");
    page.from(x, deep);
    page.key(6, { hips: [0, 0.6, -0.04], pelvis: [2, 28, 0], chest: [4, 38, 0], head: [2, 4, 0], shrug: [0, 0], footR: stood(...right, 26), footL: stood(...left, 22), ball: gripped(0, -0.72, 0.6) }, "both");
    page.key(7, { ball: gripped(-0.34, -0.1, 0.62) }, "both");
    page.key(8, { hips: [0, 1, 0], lift: 0, pelvis: [2, -2, 2], chest: [8, -6, 5], head: [6, -7, 5], footL: stood(...left, 22, 46), footR: stood(...right, 26, 46), ball: gripped(-0.78, 0.92, 0.32), ...RISING }, "in");
    /* The ball goes behind the head, the chest comes out, the legs open. For a moment the building is quiet. */
    const far = { behind: true, palm: [-1, 0.15, 0.2], fingers: [0.1, 0.8, -0.6], shape: "hold", still: true } as const;
    page.key(10, {
      hips: [0, 1, 0.03], pelvis: [2, -12, 3], chest: [4, -16, 5], head: [2, -4, 4], ball: gripped(0.02, 1.95, -0.24), L: arm([0.62, 0.78, 0.05], [-0.42, 0.85, -0.3], far), R: arm([0.62, 0.78, 0.05], [-0.42, 0.85, -0.3], far),
      footL: leg([0.5, -0.72, 0.42], [0.2, -0.72, -0.66], 40), footR: leg([0.56, -0.7, 0.36], [0.24, -0.66, -0.7], 42),
    }, "out");
    page.key(11, { chest: [4, -18, 5], pelvis: [2, -14, 3], ball: gripped(0.02, 1.95, -0.3) }, "both");
    page.key(13, { hips: [0, 0.98, 0.02], pelvis: [0, 18, 0], chest: [0, 16, 0], head: [0, 9, 0], L: onRim(rim, 0.2), R: onRim(rim, -0.2), footL: leg([0.32, -0.8, 0.5], [0.1, -0.95, -0.2], 30), footR: leg([0.36, -0.8, 0.46], [0.12, -0.95, -0.25], 30) }, "in");
    const low = Math.max(0.06, page.liftFor(13, "R", 0.84));
    leap(page, 8, 10, 11, 13, low, low + 0.16 + page.arm * 0.12);
    /* He hangs. The knees come up to the chest, the feet to us, then he swings back and has another look around. */
    const hung = Math.max(0.05, low - page.arm * 0.07);
    page.key(16, { lift: hung + 0.04, hips: [0, 0.98, 0.14], pelvis: [6, -30, -5], chest: [4, -8, -3], head: [2, 2, -2], footL: leg([0.34, 0.12, 0.94], [0.12, -0.72, 0.68], 10), footR: leg([0.4, -0.02, 0.92], [0.16, -0.8, 0.58], 12) }, "both");
    page.key(20, { lift: hung - 0.01, hips: [0.08, 0.98, -0.04], pelvis: [-4, 12, -7], chest: [-2, 4, -4], head: [0, 2, 2], footL: leg([0.24, -0.95, -0.1], [0.1, -0.8, -0.58], 36), footR: leg([0.3, -0.94, 0.02], [0.14, -0.86, -0.48], 36) }, "both");
    page.key(23, { lift: hung, hips: [-0.08, 0.98, 0.05], pelvis: [4, -8, 7], chest: [2, -2, 4], head: [0, 0, -2], footL: leg([0.24, -0.82, 0.5], [0.08, -0.98, 0.1], 26), footR: leg([0.28, -0.86, 0.4], [0.1, -0.98, 0.02], 28) }, "both");
    page.key(25, { lift: hung - 0.02, hips: [0, 0.98, 0], pelvis: [0, 4, 0], chest: [0, 4, 0], L: onRim(rim, 0.2), R: onRim(rim, -0.2), footL: flying(0.16, -0.92, 0.04, 34), footR: flying(0.18, -0.92, 0, 34) }, "both");
    landing(page, { x, z: deep + 0.1, touch: 27, deep: 0.6 });
    thrownDown(page, rim, 14, 35, 0.03);
  },
};

/** Ball in one hand like a grapefruit, knees up to his ears, and he looks for somebody to do it to. */
export const oneHander: Recipe = {
  name: "oneHander", like: "tomahawk", still: 14, steps: 34, loop: false, travels: true, beats: { leave: 10, slam: 18, land: 26 },
  write(page, { rim }) {
    const flight = takeOff(page, rim);
    flight.at(0.18);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-30, 2, 4], chest: [-24, 6, 4], ball: palmed("R"), R: arm([0.92, -0.32, 0.2], [0.96, -0.24, 0.1], ball({ palm: [0, 0.4, 1] })), L: arm([0.8, 0.2, 0.5], [0.55, 0.6, 0.55], open()),
      footL: leg(swing(4, 10), swing(-52), 44), footR: leg([0.42, 0.2, 0.9], [0.1, -0.95, 0.1], 22),
    }, "out");
    flight.at(0.44);
    page.key(13, {
      hips: [0, 1, 0], pelvis: [-24, -4, 12], chest: [-14, -10, 18], head: [-10, -8, 10], R: arm([0.78, 0.62, 0.05], [0.7, 0.72, 0], ball()), L: arm([0.85, -0.3, 0.35], [0.8, 0.1, 0.5], open({ shape: "fist" })),
      footL: leg([0.42, -0.4, 0.82], [0.1, -0.72, -0.68], 42), footR: leg([0.62, 0.08, 0.78], [0.12, -0.9, -0.4], 32),
    }, "out");
    flight.at(0.74);
    page.key(16, {
      hips: [0, 1, 0], pelvis: [-24, -8, 14], chest: [-12, -14, 21], head: [-10, -9, 12], R: arm([0.62, 0.78, -0.1], [0.5, 0.86, -0.15], ball()), L: arm([0.88, -0.2, 0.3], [0.8, 0.25, 0.45], open({ shape: "fist" })),
      footL: leg([0.46, -0.28, 0.84], [0.1, -0.66, -0.74], 44), footR: leg([0.66, 0.14, 0.74], [0.14, -0.86, -0.48], 34),
    }, "both");
    throwDown(page, rim, flight, 18);
    /* Holds on, and the legs fly on without him. */
    page.from(flight.under, flight.deep);
    page.key(20, {
      hips: [0.2, 0.98, 0], pelvis: [-10, -14, -30], chest: [-12, -4, -12], head: [-8, 0, -6], R: onRim(rim, 0.16, 0.1), L: arm([0.8, -0.4, 0.4], [0.7, 0, 0.7], open({ shape: "fist" })),
      footL: leg([0.6, 0.1, 0.8], [0.35, -0.75, 0.5], 20), footR: leg([0.1, 0.1, 0.98], [0, -0.8, 0.5], 22),
    }, "out");
    const hangs = Math.max(0.06, page.liftFor(20, "R", 0.92));
    page.key(20, { lift: hangs }, "out");
    page.key(23, { hips: [-0.12, 0.98, 0], lift: hangs - 0.02, pelvis: [-8, 6, 14], chest: [-10, 4, 5], R: onRim(rim, 0.16, 0.1), footL: leg(swing(10, 12), swing(-30), 34), footR: leg(swing(20, 12), swing(-44), 38) }, "both");
    landing(page, { x: flight.under, z: flight.deep + 0.05, touch: 26, deep: 0.62 });
    thrownDown(page, rim, 19, 33);
  },
};

/** One step, one stretch, and an arm that is longer than the way to the hoop. */
export const reach: Recipe = {
  name: "reach", like: "dunk", still: 14, steps: 32, loop: false, travels: true, beats: { leave: 10, slam: 17, land: 23 },
  write(page, { rim }) {
    const flight = takeOff(page, rim);
    const { deep } = flight;
    flight.at(0.2);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-34, 0, 6], chest: [-28, 0, 4], ball: palmed("R"), R: arm([0.7, 0.1, 0.65], [0.6, 0.7, 0.3], ball({ palm: [0.1, 0.3, 1] })), L: arm([0.5, 0.2, 0.8], [0, 0.6, 0.8], open()),
      footL: leg(swing(-24, 2), swing(-34), 48), footR: leg(swing(88, 8), swing(16), 16),
    }, "out");
    flight.at(0.42);
    page.key(13, {
      hips: [0, 1, 0], pelvis: [-36, 6, -8], chest: [-34, 6, -12], head: [-15, -4, -5], R: arm([0.72, 0.68, 0.1], [0.72, 0.7, 0.05], ball({ palm: [0.3, 0.2, 1] })), L: arm([0.92, -0.35, -0.1], [0.9, -0.4, 0.05], open()),
      footL: leg([0.42, -0.86, -0.3], [0.5, -0.72, -0.5], 50), footR: leg(swing(62, 6), swing(8), 26),
    }, "out");
    flight.at(0.72);
    page.key(15, { hips: [0, 1, 0], pelvis: [-36, 7, -10], chest: [-34, 7, -14], head: [-15, -3, -6], R: arm([0.7, 0.71, 0], [0.7, 0.72, 0], ball({ palm: [0.3, 0.1, 1] })), footL: leg([0.5, -0.8, -0.34], [0.62, -0.6, -0.5], 50), footR: leg(swing(50, 6), swing(-4), 32) }, "both");
    throwDown(page, rim, flight, 17);
    page.key(17, { footL: leg([0.36, -0.88, -0.2], [0.4, -0.72, -0.55], 44), footR: leg(swing(34, 8), swing(-12), 34) }, "both");
    page.from(flight.under, deep);
    page.key(19, { hips: [0, 0.98, 0], pelvis: [-18, 10, 0], chest: [-20, 16, -6], head: [-12, 4, -4], R: arm([0.72, 0.1, 0.6], [0.45, -0.6, 0.65], open()), L: arm([0.88, -0.2, 0.2], [0.8, 0.1, 0.5], open()), footL: leg(swing(-4, 10), swing(-34), 40), footR: leg(swing(16, 10), swing(-20), 36) }, "both");
    landing(page, { x: flight.under, z: deep + 0.05, touch: 23, deep: 0.72 });
    thrownDown(page, rim, 18, 31);
  },
};

/** Flies past under the hoop, looks at us, and puts it in behind his own head. */
export const reverse: Recipe = {
  name: "reverse", still: 15, steps: 34, loop: false, travels: true, beats: { leave: 10, slam: 18, land: 25 },
  write(page, { rim }) {
    const { leg: long } = page;
    const way = wayFor(page);
    driveOutAndBack(page, way);
    const from = way.off - 0.24 * long;
    const end = rim[0] - 0.1;
    const deep = rim[2] + RIM_RADIUS + 0.12;
    const at = (share: number): void => { page.from(from + (end - from) * share, way.z + (deep - way.z) * share); };
    at(0);
    page.key(10, { hips: [0, 1, 0], pelvis: [-34, -2, 7], chest: [-28, -6, 9], head: [-14, -8, 4], footL: stood(way.off, way.z, 8, 54), footR: leg(swing(98, 8), swing(12), 14), ball: gripped(-0.6, 0.5, 0.55), ...RISING }, "in");
    at(0.3);
    page.key(12, { hips: [0, 1, 0], pelvis: [-22, 6, 4], chest: [-12, 14, 2], head: [-10, 0, 0], ball: gripped(-0.1, -0.35, 0.66), L: POCKET.R, R: POCKET.L, footL: leg(swing(-6, 4), swing(-54), 46), footR: leg(swing(84, 14), swing(-24), 26) }, "both");
    /* Turns to us in the air, and everything opens: chest, elbows, knees. */
    const over = { behind: true, palm: [-1, 0.1, 0.2], fingers: [0.1, 0.85, -0.5], shape: "hold", still: true } as const;
    at(0.66);
    page.key(15, {
      hips: [0, 1, 0], pelvis: [6, -8, -6], chest: [14, -14, -9], head: [6, -6, -5], ball: gripped(0.04, 2.0, 0.02), L: arm([0.4, 0.9, 0.12], [-0.1, 0.99, 0], over), R: arm([0.4, 0.9, 0.12], [-0.1, 0.99, 0], over),
      footL: leg([0.42, -0.82, 0.1], [0.24, -0.42, -0.86], 46), footR: leg([0.5, -0.78, 0.2], [0.26, -0.36, -0.88], 46),
    }, "out");
    at(0.86);
    page.key(16, { chest: [16, -17, -11], pelvis: [8, -11, -7], ball: gripped(0.04, 2.02, -0.1) }, "both");
    at(1);
    page.key(18, { hips: [0, 0.98, 0], pelvis: [10, -6, -8], chest: [14, -6, -8], head: [6, 6, -4], L: onRim(rim, 0.24), R: onRim(rim, -0.16), footL: leg([0.36, -0.84, 0.3], [0.2, -0.6, -0.76], 40), footR: leg([0.42, -0.8, 0.36], [0.2, -0.56, -0.8], 40) }, "in");
    const low = Math.max(0.05, page.liftFor(18, "L", 0.86));
    leap(page, 10, 15, 16, 18, low, low + 0.2 + page.arm * 0.12);
    page.key(21, { lift: Math.max(0.05, low - page.arm * 0.06), hips: [-0.12, 0.98, 0.08], pelvis: [8, -14, 12], chest: [10, -4, 6], head: [4, 0, 2], footL: leg([0.3, -0.62, 0.7], [0.1, -0.95, 0.2], 26), footR: leg([0.4, -0.66, 0.6], [0.2, -0.95, 0.1], 28) }, "both");
    page.key(23, { lift: Math.max(0.04, low - page.arm * 0.08), hips: [0, 0.98, 0], pelvis: [4, 2, 2], chest: [6, 2, 2], L: onRim(rim, 0.24), R: onRim(rim, -0.16) }, "both");
    landing(page, { x: end, z: deep + 0.08, touch: 25 });
    page.key(18, { ball: { ...gripped(0, 0, 0), on: "court", at: [rim[0], rim[1] + 0.12, rim[2] + 0.06] } }, "in");
    thrownDown(page, rim, 19, 33, 0.03);
  },
};
