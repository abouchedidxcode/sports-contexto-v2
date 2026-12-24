import { arm, gripped, leg, loose, palmed, stood, swing, type HandMore } from "../goals";
import type { Page, Recipe } from "../recipe";
import { RIM_RADIUS, type Vec3 } from "../../contract";
import { driveOutAndBack, wayFor, type Approach } from "./approach";
import { leap, thrownDown } from "./flights";
import { ABOVE, onRim, overRim, POCKET, RISING } from "./holds";
import { landing } from "./parts";

/** One foot, one hand, high above the rim. All three start alike and are three different people in the air. */

const LEAVE = 10;
const SLAM = 19;
const ball = (more: HandMore = {}): HandMore => ({ shape: "palm", palm: [0, 0.2, 1], still: true, ...more });
const open = (more: HandMore = {}): HandMore => ({ shape: "open", still: true, ...more });

export interface Flight {
  way: Approach;
  /** Where the body is above the floor when the ball goes in, and under the rim afterwards. */
  end: number;
  under: number;
  deep: number;
  /** Continue the page at this share of the way through the air. */
  at(share: number): void;
}

/** Run-up and take-off: the right knee goes up, everything else gets long. */
export function takeOff(page: Page, rim: Vec3): Flight {
  const { leg: long, bones } = page;
  const way = wayFor(page);
  driveOutAndBack(page, way);
  const from = way.off - 0.24 * long;
  const end = rim[0] + 0.1 + bones.shoulders * 0.5 + page.arm * 0.66;
  const deep = rim[2] + 0.55;
  page.from(from, way.z);
  page.key(LEAVE, {
    hips: [0, 1, 0], pelvis: [-34, -2, 7], chest: [-28, -6, 9], head: [-14, -8, 4], footL: stood(way.off, way.z, 8, 54), footR: leg(swing(100, 8), swing(12), 14),
    ball: gripped(-0.85, 1.05, 0.35), ...RISING,
  }, "in");
  return { way, end, deep, under: rim[0] + 0.2 + bones.shoulders * 0.4, at: (share) => { page.from(from + (end - from) * share, way.z + (deep - way.z) * share); } };
}

/** The hand goes through the ring with the ball, the body folds over it. Sets how high all of this happens. */
export function throwDown(page: Page, rim: Vec3, { at }: Flight, slam = SLAM): void {
  at(1);
  page.key(slam, {
    hips: [0, 0.98, 0], pelvis: [-20, 14, -2], chest: [-22, 18, -10], head: [-16, 4, -8], R: overRim(rim, 0.06), ball: palmed("R"),
    L: arm([0.9, -0.35, 0.3], [0.8, 0.1, 0.5], open({ shape: "fist" })), footL: leg(swing(34, 8), swing(-30), 34), footR: leg(swing(56, 12), swing(-20), 30),
  }, "in");
  const low = Math.max(0.05, page.liftFor(slam, "R", 0.9));
  leap(page, LEAVE, slam - 4, slam - 2, slam, low, low + 0.34 + page.arm * 0.14);
}

/** One hand stays on the iron, the body swings under it and lets go. */
function swingOnce(page: Page, rim: Vec3, { under, deep }: Flight): void {
  page.from(under, deep);
  page.key(SLAM + 2, {
    hips: [0.12, 0.98, 0], pelvis: [-14, -6, -14], chest: [-16, 0, -6], head: [-10, 2, -4], R: onRim(rim, 0.16, 0.1), L: arm([0.85, -0.5, 0.3], [0.7, -0.5, 0.5], open()),
    footL: leg(swing(30, 16), swing(-22), 34), footR: leg(swing(48, 14), swing(-34), 34),
  }, "out");
  const hangs = Math.max(0.04, page.liftFor(SLAM + 2, "R", 0.94));
  page.key(SLAM + 2, { lift: hangs }, "out");
  page.key(SLAM + 4, { hips: [-0.1, 0.98, 0], lift: hangs - 0.02, pelvis: [-8, 6, 12], chest: [-10, 4, 4], R: onRim(rim, 0.16, 0.1), footL: leg(swing(4, 10), swing(-24), 34), footR: leg(swing(10, 10), swing(-38), 38) }, "both");
}

/** The classic: two steps, both hands, the whole back behind it, and then he holds on for a swing. */
export const dunk: Recipe = {
  name: "dunk", still: 15, steps: 35, loop: false, travels: true, beats: { leave: LEAVE, slam: SLAM, land: 27 },
  write(page, { rim }) {
    const { way } = takeOff(page, rim);
    const [from, under, deep] = [way.off - 0.24 * page.leg, rim[0] + 0.04, rim[2] + RIM_RADIUS + 0.14];
    const at = (share: number): void => { page.from(from + (under - from) * share, way.z + (deep - way.z) * share); };
    at(0.2);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-34, -4, 7], chest: [-26, -8, 9], ball: gripped(-0.42, page.over(0.86), 0.24), ...ABOVE, footL: leg(swing(-22, 2), swing(-44), 46), footR: leg(swing(96, 9), swing(8), 20),
    }, "out");
    /* Bent like a bow: the ball behind him, the heels behind him, the belly in front. */
    at(0.46);
    page.key(13, { hips: [0, 1, 0], pelvis: [-32, -10, 9], chest: [-18, -15, 11], head: [-12, -6, 7], ball: gripped(-0.1, page.over(0.86), -0.06), footL: leg(swing(-26, 5), swing(-82), 48), footR: leg(swing(74, 13), swing(-34), 28) }, "out");
    at(0.8);
    page.key(16, { hips: [0, 1, 0], pelvis: [-26, -12, 7], chest: [-12, -17, 8], head: [-10, -4, 6], ball: gripped(0, page.over(0.84), -0.22), footL: leg(swing(-22, 8), swing(-96), 48), footR: leg(swing(48, 15), swing(-58), 34) }, "both");
    at(0.94);
    page.key(18, { pelvis: [-18, 4, 3], chest: [-10, -2, 4], head: [-8, 2, 3], ball: gripped(0, page.over(0.93), 0.14), footL: leg(swing(-4, 9), swing(-72), 42), footR: leg(swing(40, 14), swing(-40), 32) }, "in");
    at(1);
    page.key(SLAM, {
      hips: [0, 0.98, 0], pelvis: [-12, 18, 0], chest: [-8, 17, 0], head: [-6, 8, 1], ball: loose([rim[0], rim[1] + 0.1, rim[2] + 0.05]), L: onRim(rim, 0.22), R: onRim(rim, -0.2), footL: leg(swing(38, 10), swing(-24), 32), footR: leg(swing(52, 12), swing(-14), 30),
    }, "in");
    const low = Math.max(0.05, page.liftFor(SLAM, "R", 0.86));
    leap(page, LEAVE, SLAM - 4, SLAM - 2, SLAM, low, low + 0.28 + page.arm * 0.14);
    const hangs = Math.max(0.05, low - page.arm * 0.07);
    page.key(SLAM + 3, { lift: hangs + 0.03, hips: [-0.05, 0.98, 0.12], pelvis: [-4, -28, 8], chest: [-6, -8, 5], head: [-2, 1, 3], footL: leg([0.34, 0, 0.94], [0.14, -0.8, 0.56], 12), footR: leg([0.42, 0.14, 0.9], [0.18, -0.72, 0.64], 10) }, "both");
    page.key(SLAM + 6, { lift: hangs - 0.02, hips: [0.05, 0.98, -0.02], pelvis: [-4, 8, -6], chest: [-4, 3, -4], head: [0, 2, 0], L: onRim(rim, 0.22), R: onRim(rim, -0.2), footL: leg(swing(-6, 12), swing(-36), 38), footR: leg(swing(2, 14), swing(-30), 38) }, "both");
    landing(page, { x: under, z: deep + 0.08, touch: 27 });
    thrownDown(page, rim, SLAM + 1, 34, 0.03);
  },
};

/** Up with the ball in one hand, back down to the other hip while everybody else is already falling, up again and through. */
export const doubleClutch: Recipe = {
  name: "doubleClutch", like: "dunk", still: 12, steps: 34, loop: false, travels: true, beats: { leave: LEAVE, slam: SLAM, land: 26 },
  write(page, { rim }) {
    const flight = takeOff(page, rim);
    flight.at(0.2);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-34, -4, 9], chest: [-26, -8, 12], ball: palmed("R"), R: arm([0.55, 0.8, 0.05], [0.42, 0.9, 0], ball()), L: arm([0.9, -0.1, 0.4], [0.85, -0.4, 0.35], open()),
      footL: leg(swing(-20, 2), swing(-46), 46), footR: leg(swing(92, 10), swing(2), 22),
    }, "out");
    flight.at(0.36);
    page.key(12, {
      hips: [0, 1, 0], pelvis: [-32, -4, 10], chest: [-24, -9, 14], head: [-14, -8, 8], R: arm([0.46, 0.88, 0], [0.42, 0.9, 0], ball()), L: arm([0.95, 0.05, 0.35], [0.9, -0.25, 0.4], open()),
      footL: leg(swing(-26, 2), swing(-62), 48), footR: leg(swing(80, 12), swing(-14), 26),
    }, "both");
    /* Down again. The knees come up under him, the ball goes to the left hip. */
    flight.at(0.56);
    page.key(14, {
      hips: [0, 1, 0], pelvis: [-26, 8, 2], chest: [-2, 16, -4], head: [-8, 2, -2], ball: gripped(0.34, -0.2, 0.62), L: POCKET.R, R: POCKET.L,
      footL: leg(swing(18, 6), swing(-74), 40), footR: leg(swing(58, 14), swing(-44), 34),
    }, "both");
    flight.at(0.72);
    page.key(16, { hips: [0, 1, 0], pelvis: [-24, 4, 4], chest: [-4, 10, 2], head: [-10, 0, 2], ball: gripped(0.2, 0.05, 0.62), footL: leg(swing(12, 8), swing(-82), 44), footR: leg(swing(50, 16), swing(-56), 38) }, "both");
    flight.at(0.86);
    page.key(17, {
      hips: [0, 1, 0], pelvis: [-28, -6, 8], chest: [-22, -10, 12], ball: palmed("R"), R: arm([0.5, 0.85, -0.1], [0.05, 0.9, -0.42], ball({ behind: true })), L: arm([0.85, 0.2, 0.45], [0.7, 0.5, 0.5], open()),
      footL: leg(swing(-14, 8), swing(-86), 46), footR: leg(swing(38, 16), swing(-58), 40),
    }, "in");
    throwDown(page, rim, flight);
    swingOnce(page, rim, flight);
    landing(page, { x: flight.under, z: flight.deep + 0.05, touch: 26 });
    thrownDown(page, rim, SLAM + 1, 33);
  },
};

/** Out to the rim, down past the knee, up behind, over the top: the arm draws one full circle before the ball goes in. */
export const windmill: Recipe = {
  name: "windmill", still: 14, steps: 34, loop: false, travels: true, beats: { leave: LEAVE, slam: SLAM, land: 26 },
  write(page, { rim }) {
    const flight = takeOff(page, rim);
    flight.at(0.16);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-36, 0, 5], chest: [-32, 0, 4], ball: palmed("R"), R: arm([0.95, 0.1, 0.25], [0.98, -0.1, 0.2], ball({ palm: [0, 0.3, 1] })), L: arm([0.85, 0.1, 0.3], [0.8, 0.45, 0.3], open()),
      footL: leg(swing(-22, 2), swing(-40), 46), footR: leg(swing(96, 10), swing(10), 20),
    }, "out");
    flight.at(0.32);
    page.key(12, { hips: [0, 1, 0], pelvis: [-34, 6, 4], chest: [-26, 12, 0], head: [-14, 0, 0], R: arm([0.62, -0.75, 0.25], [0.55, -0.84, 0.15], ball({ palm: [-0.2, 0, 1] })), L: arm([0.85, 0.35, 0.2], [0.7, 0.7, 0.2], open()), footR: leg(swing(94, 14), swing(-6), 24), footL: leg(swing(-22, 4), swing(-56), 48) }, "even");
    flight.at(0.44);
    page.key(13, { hips: [0, 1, 0], pelvis: [-28, 8, 6], chest: [-12, 16, 4], R: arm([-0.05, -0.95, 0.35], [-0.35, -0.9, 0.3], ball({ palm: [-0.3, 0, 1] })), L: arm([0.9, 0.2, -0.1], [0.85, 0.5, -0.1], open()), footR: leg(swing(86, 18), swing(-18), 28), footL: leg(swing(-18, 6), swing(-70), 48) }, "even");
    flight.at(0.56);
    page.key(14, { hips: [0, 1, 0], pelvis: [-22, 4, 10], chest: [2, 8, 14], head: [-8, -2, 8], R: arm([-0.62, -0.45, 0.65], [-0.94, -0.2, 0.3], ball({ palm: [-0.2, 0.3, 1] })), L: arm([0.8, -0.35, -0.35], [0.9, -0.3, -0.1], open()), footR: leg(swing(76, 22), swing(-28), 30), footL: leg(swing(-12, 8), swing(-80), 48) }, "even");
    flight.at(0.68);
    page.key(15, { hips: [0, 1, 0], pelvis: [-20, -2, 14], chest: [4, -4, 22], head: [-8, -6, 12], R: arm([-0.55, 0.45, 0.6], [-0.85, 0.5, 0.1], ball({ palm: [0, 0.5, 1] })), L: arm([0.75, -0.6, -0.3], [0.85, -0.45, 0], open()), footR: leg(swing(66, 24), swing(-38), 32), footL: leg(swing(-10, 10), swing(-88), 48) }, "even");
    flight.at(0.8);
    page.key(16, { hips: [0, 1, 0], pelvis: [-24, -6, 12], chest: [-10, -10, 18], head: [-12, -8, 10], R: arm([0.02, 0.98, 0.1], [-0.18, 0.96, -0.1], ball({ behind: true })), L: arm([0.85, -0.45, 0], [0.85, -0.25, 0.3], open()), footR: leg(swing(56, 22), swing(-46), 34), footL: leg(swing(-12, 10), swing(-92), 48) }, "even");
    flight.at(0.9);
    page.key(17, { hips: [0, 1, 0], pelvis: [-28, -6, 8], chest: [-22, -8, 8], head: [-14, -6, 4], R: arm([0.55, 0.84, 0], [0.55, 0.84, -0.05], ball()), L: arm([0.9, -0.1, 0.3], [0.85, 0.2, 0.4], open()), footR: leg(swing(48, 18), swing(-50), 36), footL: leg(swing(-6, 10), swing(-84), 46) }, "even");
    throwDown(page, rim, flight);
    swingOnce(page, rim, flight);
    landing(page, { x: flight.under, z: flight.deep + 0.05, touch: 26 });
    thrownDown(page, rim, SLAM + 1, 33);
  },
};

/** The ball goes far behind the head and stays there. Then it comes over the top like an axe. */
export const tomahawk: Recipe = {
  name: "tomahawk", still: 15, steps: 32, loop: false, travels: true, beats: { leave: LEAVE, slam: SLAM, land: 24 },
  write(page, { rim }) {
    const flight = takeOff(page, rim);
    flight.at(0.2);
    page.key(11, {
      hips: [0, 1, 0], pelvis: [-36, -4, 8], chest: [-30, -8, 10], ball: palmed("R"), R: arm([0.7, 0.62, 0], [0.45, 0.85, -0.2], ball()), L: arm([0.4, 0.62, 0.6], [-0.1, 0.8, 0.6], open()),
      footL: leg(swing(-22, 2), swing(-44), 46), footR: leg(swing(98, 8), swing(14), 18),
    }, "out");
    flight.at(0.42);
    page.key(13, {
      hips: [0, 1, 0], pelvis: [-36, -8, 14], chest: [-20, -14, 20], head: [-14, -8, 12], R: arm([0.6, 0.8, -0.1], [-0.55, 0.72, -0.45], ball({ behind: true })), L: arm([0.75, 0.15, 0.6], [0.55, 0.5, 0.6], open()),
      footL: leg(swing(-28, 4), swing(-78), 48), footR: leg(swing(88, 12), swing(-22), 24),
    }, "out");
    flight.at(0.8);
    page.key(17, {
      hips: [0, 1, 0], pelvis: [-34, -8, 15], chest: [-18, -15, 22], head: [-14, -8, 13], R: arm([0.55, 0.84, -0.12], [-0.68, 0.6, -0.5], ball({ behind: true })), L: arm([0.85, 0, 0.5], [0.7, 0.35, 0.6], open()),
      footL: leg(swing(-24, 6), swing(-92), 50), footR: leg(swing(78, 14), swing(-34), 28),
    }, "both");
    flight.at(0.92);
    page.key(18, { hips: [0, 1, 0], pelvis: [-28, 4, 6], chest: [-22, 2, 6], head: [-14, 0, 4], R: arm([0.5, 0.86, 0.1], [0.62, 0.78, 0], ball()), L: arm([0.92, -0.2, 0.3], [0.85, 0, 0.5], open({ shape: "fist" })), footL: leg(swing(8, 8), swing(-66), 44), footR: leg(swing(66, 12), swing(-26), 28) }, "in");
    throwDown(page, rim, flight);
    /* No hanging about: the arm follows through, down past the knee. */
    page.from(flight.under + 0.12, flight.deep);
    page.key(21, {
      hips: [0, 0.98, 0], pelvis: [-14, 16, -4], chest: [-18, 24, -10], head: [-12, 6, -6], R: arm([0.62, -0.6, 0.5], [0.4, -0.85, 0.3], open()), L: arm([0.85, 0.1, -0.2], [0.8, 0.3, 0.2], open({ shape: "fist" })),
      footL: leg(swing(24, 10), swing(-34), 32), footR: leg(swing(34, 12), swing(-30), 30),
    }, "out");
    landing(page, { x: flight.under + 0.08, z: flight.deep + 0.05, touch: 24, deep: 0.62 });
    thrownDown(page, rim, SLAM + 1, 31);
  },
};
