import { JOINTS, type Bones, type Move, type Rig, type Vec3 } from "../../contract";
import { BALL_RADIUS, FOOT, TOE_HEIGHT } from "../bones";
import { qRotate, v3, type V3 } from "../math";
import { palmPoint } from "../solve";
import type { OpenRig } from "../rig";

/** What an eye trips over, as numbers. Used by the tests, the lab and `check.ts`. */

export type Fault = "slide" | "skip" | "sink" | "float" | "flip" | "whip" | "grip" | "tangle";
export interface Finding { fault: Fault; step: number; part: string; size: number }

const add = (a: Vec3 | V3, b: Vec3 | V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3 | V3, b: Vec3 | V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const size = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** One step, everything in metres on the court. */
export interface Frame {
  step: number;
  rig: Rig;
  travel: Vec3;
  toe: { L: V3; R: V3 };
  /** Lowest point of each sole above the floor. */
  sole: { L: number; R: number };
}

export function sole(rig: Rig, side: "L" | "R"): number {
  const { bones, at, turn } = rig;
  const [ankle, toe] = side === "L" ? (["ankleL", "toeL"] as const) : (["ankleR", "toeR"] as const);
  const heel = add(at[ankle], qRotate(turn[ankle], [0, -bones.ankle, -FOOT.heel * bones.foot], v3()))[1];
  const ball = at[toe][1] - bones.ankle * TOE_HEIGHT;
  return Math.min(heel, ball);
}

export function framesOf(move: Move, bones: Bones, every = 1): Frame[] {
  const frames: Frame[] = [];
  for (let step = 0; step <= move.steps - 1 + (move.loop ? 1 : 0) + 1e-6; step += every) {
    const rig = move.pose(step, bones);
    const travel = move.travel(step, bones);
    frames.push({ step, rig, travel, toe: { L: add(rig.at.toeL, travel), R: add(rig.at.toeR, travel) }, sole: { L: sole(rig, "L") + travel[1], R: sole(rig, "R") + travel[1] } });
  }
  return frames;
}

const LIMBS = [["shoulderL", "elbowL", "wristL"], ["shoulderR", "elbowR", "wristR"], ["hipL", "kneeL", "ankleL"], ["hipR", "kneeR", "ankleR"]] as const;

/** The side to which a limb is bent, or null when it is as good as straight. */
function bend({ at }: Rig, [top, middle, end]: (typeof LIMBS)[number]): V3 | null {
  const [upper, lower] = [sub(at[middle], at[top]), sub(at[end], at[middle])];
  const side = cross(upper, lower);
  const share = size(side) / (size(upper) * size(lower) || 1);
  return share < 0.45 ? null : [side[0] / size(side), side[1] / size(side), side[2] / size(side)];
}

export function measure(move: Move, bones: Bones): Finding[] {
  const found: Finding[] = [];
  const frames = framesOf(move, bones);
  const stands = (frame: Frame, side: "L" | "R"): boolean => frame.toe[side][1] - bones.ankle * TOE_HEIGHT < 0.014;
  const note = (fault: Fault, step: number, part: string, much: number): void => { found.push({ fault, step, part, size: Math.round(much * 1000) / 1000 }); };
  const slid = { L: 0, R: 0 };
  frames.forEach((frame, i) => {
    const { step, rig, travel } = frame;
    const next = frames[i + 1];
    for (const side of ["L", "R"] as const) {
      if (frame.sole[side] < -0.012) note("sink", step, side, -frame.sole[side]);
      const far = next && stands(frame, side) && stands(next, side) ? Math.hypot(next.toe[side][0] - frame.toe[side][0], next.toe[side][2] - frame.toe[side][2]) : 0;
      if (far > 0.012 && slid[side] > 0.012) note("slide", step, side, far);
      else if (far > 0.05) note("skip", step, side, far);
      slid[side] = far;
    }
    if (travel[1] < 0.012 && Math.min(frame.sole.L, frame.sole.R) > 0.025) note("float", step, "feet", Math.min(frame.sole.L, frame.sole.R));
    if (stands(frame, "L") && stands(frame, "R")) {
      const across = sub(rig.at.hipL, rig.at.hipR);
      const apart = dot(sub(frame.toe.L, frame.toe.R), across) / size(across);
      if (apart < -0.02) note("tangle", step, "feet", -apart);
    }
    if (rig.ball?.held === "both") for (const side of ["L", "R"] as const) {
      const off = size(sub(palmPoint(rig as unknown as OpenRig, side, v3()), rig.ball.at));
      if (off > BALL_RADIUS * 0.6) note("grip", step, side, off);
    }
    if (!next) return;
    for (const limb of LIMBS) {
      const [now, then] = [bend(rig, limb), bend(next.rig, limb)];
      if (now && then && dot(now, then) < -0.35) note("flip", step, limb[1], -dot(now, then));
    }
    for (const wrist of ["wristL", "wristR"] as const) {
      const far = size(sub(sub(next.rig.at[wrist], next.rig.at.chest), sub(rig.at[wrist], rig.at.chest)));
      if (far > (bones.upperArm + bones.forearm) * 1.35) note("whip", step, wrist, far);
    }
  });
  return found;
}

/** How far two poses are apart: the joint that differs most, in metres. */
export function apart(one: Rig, two: Rig): number {
  return Math.max(...JOINTS.map((joint) => size(sub(one.at[joint], two.at[joint]))));
}
