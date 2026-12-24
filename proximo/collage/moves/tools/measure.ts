import { JOINTS, type Bones, type Joint, type Move, type Rig, type Vec3 } from "../../contract";
import { BALL_RADIUS, FOOT, TOE_HEIGHT } from "../bones";
import { qRotate, v3, type V3 } from "../math";

/** What an eye trips over, as numbers. Used by the tests, the lab and `check.ts`. */

export type Fault = "slide" | "skip" | "sink" | "float" | "flip" | "whip" | "grip" | "tangle";
export interface Finding { fault: Fault; step: number; part: string; size: number }

const add = (a: Vec3 | V3, b: Vec3 | V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3 | V3, b: Vec3 | V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const size = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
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

/** Air between a palm and the leather, in metres. Less than nothing: the hand is inside the ball. */
export function palmGap(rig: Rig, side: "L" | "R"): number {
  if (!rig.ball) return 0;
  const { at, turn, bones } = rig;
  const wrist = side === "L" ? "wristL" : "wristR";
  const palm = add(at[wrist], qRotate(turn[wrist], [0, -0.55 * bones.hand, 0], v3()));
  return size(sub(palm, rig.ball.at)) - BALL_RADIUS - bones.hand * 0.1;
}

const LIMBS = [["shoulderL", "elbowL", "wristL"], ["shoulderR", "elbowR", "wristR"], ["hipL", "kneeL", "ankleL"], ["hipR", "kneeR", "ankleR"]] as const;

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
      const gap = palmGap(rig, side);
      if (gap > 0.05 || gap < -0.09) note("grip", step, side, gap);
    }
    if (!next) return;
    /* The middle of a limb that jumps while both its ends hardly move. */
    for (const [top, middle, end] of LIMBS) {
      const moved = (joint: Joint): number => size(sub(sub(next.rig.at[joint], next.rig.at.chest), sub(rig.at[joint], rig.at.chest)));
      const [far, ends] = [moved(middle), Math.max(moved(top), moved(end))];
      if (far > 0.2 && far > ends * 1.6) note("flip", step, middle, far);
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
