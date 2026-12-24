import type { Side } from "../contract";
import { BALL_RADIUS, girthOf } from "./bones";
import type { BallGoal } from "./goals";
import { add, copy, lerp, mix, q4, qAxis, qMix, qMul, qRotate, set, UP, v3, type Q4, type V3 } from "./math";
import { ballOf, dropBall, type OpenRig } from "./rig";
import type { Between } from "./track";

/** Where the ball is: in a palm, on a fingertip, between two hands, or on its own. */

export interface Shift { x: number; y: number; z: number }

const nearBall = v3();
const farBall = v3();
const carried = v3();
const turnA = q4();
const turnB = q4();

/** Between two hands, against a hip or on its own: known before the arms are. */
function free(goal: BallGoal, rig: OpenRig, shift: Shift, out: V3): boolean {
  if (goal.on === "both") {
    const wide = rig.bones.shoulders;
    add(rig.at.chest, qRotate(rig.turn.chest, set(out, goal.at[0] * wide, goal.at[1] * wide, goal.at[2] * wide), out), out);
    return true;
  }
  if (goal.on === "hipL" || goal.on === "hipR") {
    const aside = (goal.on === "hipL" ? 1 : -1) * (girthOf(rig.bones).hipWide + BALL_RADIUS * 0.92 + goal.at[0]);
    add(rig.at.hips, qRotate(rig.turn.hips, set(out, aside, goal.at[1], goal.at[2]), out), out);
    return true;
  }
  if (goal.on === "court") { set(out, goal.at[0] - shift.x, goal.at[1] - shift.y, goal.at[2] - shift.z); return true; }
  return false;
}

/** The place of a ball that hands may lie on. Null when the ball follows a hand itself. */
export function ballBefore(now: Between<BallGoal | null>, rig: OpenRig, shift: Shift): V3 | null {
  const { from, to, share } = now;
  const first = from ? free(from, rig, shift, nearBall) : false;
  const second = to ? free(to, rig, shift, farBall) : false;
  if (first && second) return lerp(nearBall, farBall, share, carried);
  if (first && share < 0.5) return copy(nearBall, carried);
  if (second && share >= 0.5) return copy(farBall, carried);
  return first ? copy(nearBall, carried) : second ? copy(farBall, carried) : null;
}

/** The hand whose palm or fingertip carries the ball now, or is about to. */
export function holderOf({ from, to, share }: Between<BallGoal | null>): Side | null {
  for (const goal of share < 0.5 ? [from, to] : [to, from]) {
    if (goal?.on === "L" || goal?.on === "tipL") return "L";
    if (goal?.on === "R" || goal?.on === "tipR") return "R";
  }
  return null;
}

function place(goal: BallGoal, rig: OpenRig, shift: Shift, out: V3): void {
  if (free(goal, rig, shift, out)) return;
  if (goal.on === "L" || goal.on === "R") palmPoint(rig, goal.on, out);
  else tipPoint(rig, goal.on === "tipL" ? "L" : "R", out);
}
/** Seams go with whoever holds the ball. */
function turned(goal: BallGoal, rig: OpenRig, out: Q4): Q4 {
  qAxis(goal.axis, goal.roll, out);
  if (goal.on === "L" || goal.on === "R") return qMul(rig.turn[goal.on === "L" ? "wristL" : "wristR"], out, out);
  return goal.on === "both" ? qMul(rig.turn.chest, out, out) : goal.on === "hipL" || goal.on === "hipR" ? qMul(rig.turn.hips, out, out) : out;
}

/** Puts the ball into the finished pose. */
export function carry(now: Between<BallGoal | null>, rig: OpenRig, shift: Shift): void {
  const { from, to, share } = now;
  /* A ball that is put away is gone at once, one that appears is there on its key. */
  if (!from || (!to && share >= 1)) { dropBall(rig); return; }
  const ball = ballOf(rig);
  const next = to ?? from;
  place(from, rig, shift, nearBall);
  turned(from, rig, turnA);
  if (share > 0 && next !== from) {
    place(next, rig, shift, farBall);
    lerp(nearBall, farBall, share, nearBall);
    if (from.on === next.on && from.axis === next.axis) turned({ ...from, roll: mix(from.roll, next.roll, share) }, rig, turnA);
    else qMix(turnA, turned(next, rig, turnB), share, turnA);
  }
  copy(nearBall, ball.at);
  ball.turn[0] = turnA[0]; ball.turn[1] = turnA[1]; ball.turn[2] = turnA[2]; ball.turn[3] = turnA[3];
  const holder = share < 1 ? from : next;
  ball.held = !holder.held ? null : holder.on === "both" ? "both" : holder.on === "court" ? null : holder.on.endsWith("L") ? "L" : "R";
}

/** Middle of a ball that lies in this palm. */
export function palmPoint(rig: OpenRig, side: Side, out: V3): V3 {
  const wrist = side === "L" ? "wristL" : "wristR";
  const { bones, at, turn } = rig;
  qRotate(turn[wrist], set(out, (side === "L" ? -1 : 1) * (BALL_RADIUS + bones.hand * 0.1), -0.55 * bones.hand, 0), out);
  return add(at[wrist], out, out);
}

/** Middle of a ball that turns on this fingertip. */
export function tipPoint(rig: OpenRig, side: Side, out: V3): V3 {
  const wrist = side === "L" ? "wristL" : "wristR";
  const { bones, at, turn } = rig;
  add(at[wrist], qRotate(turn[wrist], set(out, 0, -0.97 * bones.hand, 0), out), out);
  out[1] += BALL_RADIUS * UP[1];
  return out;
}
