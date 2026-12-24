import { arm, leg, onBall, palmed, stood, swing, type Hand } from "../goals";
import type { Page } from "../recipe";
import type { Vec3 } from "../../contract";
import { POCKET } from "./holds";

/** The jump shot: feet, knees, hips, elbow, wrist, in this order. Every shooter goes through it in their own way. */
export interface Shot {
  /** Where the body is when the feet are set, metres from the start. */
  x: number;
  z: number;
  /** Where the toes point: minus is to the left of the picture. The hoop is that way. */
  face: number;
  /** Steps of the moments. `set`: feet down, ball in both hands. `dip`: lowest. `leave`, `release`, `land`. */
  set: number;
  dip: number;
  leave: number;
  release: number;
  land: number;
  /** Metres off the floor at the top. */
  lift: number;
  /** Lowest hips, in leg lengths. */
  deep?: number;
  /** Metres the body drifts from `leave` to `land`: a fadeaway goes away from the hoop. */
  drift?: number;
  /** Degrees the trunk tilts away from the hoop at the top, and leans back. */
  tilt?: number;
  back?: number;
  /** What the legs do at the top. */
  legs?: "straight" | "tucked" | "scissors" | "knee";
  /** Half the width of the stance in leg lengths. */
  wide?: number;
  /** How high the ball waits: 0 beside the forehead, 1 above the head with the arm almost up. */
  high?: number;
}

const LEGS: Record<NonNullable<Shot["legs"]>, { L: readonly [Vec3, Vec3, number]; R: readonly [Vec3, Vec3, number] }> = {
  straight: { L: [swing(6, 3), swing(-10, 2), 42], R: [swing(2, 3), swing(-14, 2), 44] },
  tucked: { L: [swing(12, 5), swing(-52, 4), 46], R: [swing(4, 5), swing(-60, 4), 48] },
  scissors: { L: [swing(38, 6), swing(-6, 4), 36], R: [swing(-12, 5), swing(-40, 4), 46] },
  knee: { L: [swing(2, 3), swing(-14, 2), 44], R: [swing(74, 10), swing(-24, 4), 30] },
};

/** The ball lies on the fingertips, the elbow is under it. `share` 0 is the pocket at the forehead, 1 a straight arm. */
const loaded = (share: number): Hand =>
  arm([0.14, 0.18 + share * 0.55, 0.97 - share * 0.4], [0.12, 0.98, -0.1 + share * 0.15], { palm: [0, 0.85, 0.52], fingers: [0.05, 0.4, -0.9], shape: "palm" });
/** The arm stays where the ball left it and the hand hangs over, as if it reached into a jar on a shelf. */
export const GOOSENECK: Hand = arm([0.24, 0.84, 0.46], [0.2, 0.95, 0.25], { palm: [0.1, -0.75, -0.6], fingers: [0.35, -0.45, 0.8], shape: "relaxed" });
const GUIDE: Hand = onBall(0.85, 0.05, 0.45, { fingers: [-0.15, 0.95, 0.1] });
const GUIDE_AFTER: Hand = arm([0.25, 0.05, 0.95], [0.18, 0.92, 0.35], { palm: [-1, 0, 0.1], fingers: [0.1, 0.95, 0.25], shape: "open" });

/** Where the feet of a shooter stand: square to the hoop, turned by `face`, the right one a little ahead. In metres. */
export function footing({ x, z, face, wide = 0.26 }: Pick<Shot, "x" | "z" | "face" | "wide">, long: number): { left: readonly [number, number]; right: readonly [number, number] } {
  const turn = (face * Math.PI) / 180;
  const place = (out: number, front: number): readonly [number, number] => [x + (out * Math.cos(turn) + front * Math.sin(turn)) * long, z + (-out * Math.sin(turn) + front * Math.cos(turn)) * long];
  return { left: place(wide, -0.03), right: place(-wide, 0.07) };
}

/** From feet set to feet down again, arm still up. Returns nothing the page does not know: ball flight is up to the caller. */
export function jumpShot(page: Page, shot: Shot): void {
  const { leg: long } = page;
  const { x, z, face, lift, deep = 0.72, drift = 0, tilt = 0, back = 0, high = 0.25, legs = "straight" } = shot;
  const { left, right } = footing(shot, long);
  page.from(x, z).head(face);
  page.key(shot.set, { footL: stood(...left, 6), footR: stood(...right, 4) }, "in");
  page.key(shot.dip, {
    hips: [0, deep, -0.07], pelvis: [face * 0.9, 17, 0], chest: [face * 0.85, 24, 0], head: [face * 0.45, -3, -2], footL: stood(...left, 6), footR: stood(...right, 4),
    ball: { on: "both", at: [-0.3, -0.42, 0.62], roll: 0, axis: [1, 0, 0], held: true }, ...POCKET,
  }, "both");
  /* The hips start, the ball follows close to the body. */
  const rise = shot.leave - 1;
  page.key(rise, {
    hips: [0, 0.9, 0], pelvis: [face, 3, 0], chest: [face * 0.95, 6, 1], footL: stood(...left, 6, 14), footR: stood(...right, 4, 16),
    ball: palmed("R"), R: arm([0.22, -0.55, 0.85], [0.06, 0.8, 0.6], { palm: [0, 0.75, 0.6], fingers: [0, 0.65, -0.7], shape: "palm" }), L: GUIDE,
  }, "in");
  page.key(shot.leave, {
    hips: [0, 1, 0.02], lift: 0, pelvis: [face, -3, tilt * 0.3], chest: [face, -2 - back * 0.4, 2 + tilt * 0.4], head: [face * 0.5, -7, 0], footL: stood(...left, 6, 46), footR: stood(...right, 4, 50),
    R: loaded(high * 0.8),
  }, "out");
  const air = shot.land - shot.leave;
  const peak = shot.release;
  const way = (at: number): number => x + (drift * (at - shot.leave)) / air;
  for (let step = shot.leave + 1; step <= shot.land; step++) {
    /* Quick up, long at the top, down as gravity wants it. */
    const share = step <= peak ? 1 - (1 - (step - shot.leave) / (peak - shot.leave)) ** 2 : 1 - ((step - peak) / (shot.land - peak)) ** 2;
    page.from(way(step), z);
    page.key(step, { hips: [0, step === shot.land ? 0.95 : 1, 0], lift: lift * share }, "even");
  }
  const hang = LEGS[legs];
  const settle = Math.min(shot.leave + 2, peak - 1);
  page.key(settle, { pelvis: [face, -6 - back * 0.5, tilt * 0.6], chest: [face, -4 - back * 0.8, 3 + tilt * 0.8], footL: leg(...hang.L), footR: leg(...hang.R), R: loaded(high), L: GUIDE }, "out");
  page.key(peak - 1, { pelvis: [face, -7 - back * 0.6, tilt * 0.7], chest: [face, -5 - back, 4 + tilt], R: loaded(Math.min(1, high + 0.2)), L: GUIDE }, "both");
  page.key(peak, { chest: [face, -4 - back * 0.9, 5 + tilt], head: [face * 0.5, -9, 2 + tilt * 0.3], ball: palmed("R", -40), R: arm([0.22, 0.86, 0.46], [0.2, 0.95, 0.2], { palm: [0, 0.35, 0.94], fingers: [0.1, 0.9, -0.3], shape: "open" }), L: GUIDE_AFTER }, "in");
  page.key(peak + 1, { R: GOOSENECK, L: GUIDE_AFTER }, "out");
  page.key(shot.land - 1, { footL: leg(swing(8, 6), swing(-6, 3), 36), footR: leg(swing(6, 6), swing(-10, 3), 38), chest: [face, -1 - back * 0.4, 4 + tilt * 0.6], pelvis: [face, -2, tilt * 0.4] }, "both");
  const off = drift;
  page.from(x + drift, z);
  page.key(shot.land, { footL: stood(left[0] + off, left[1], 8, 18), footR: stood(right[0] + off, right[1], 6, 20), pelvis: [face, 3, 0], chest: [face, 3, 4 + tilt * 0.3], R: GOOSENECK, L: GUIDE_AFTER }, "in");
  page.key(shot.land + 2, {
    hips: [0, 0.84, -0.03], pelvis: [face, 10, 0], chest: [face, 9, 5], head: [face * 0.5, -6, 2], footL: stood(left[0] + off, left[1], 8), footR: stood(right[0] + off, right[1], 6),
    L: arm([0.3, -0.45, 0.8], [0.15, 0.35, 0.92], { shape: "open" }),
  }, "out");
  page.key(shot.land + 4, { hips: [0, 0.94, 0], pelvis: [face, 2, 1], chest: [face * 0.9, 1, 5], footL: stood(left[0] + off, left[1], 8), footR: stood(right[0] + off, right[1], 6), L: arm([0.45, -0.8, 0.3], [0.1, -0.75, 0.6]) }, "both");
}
