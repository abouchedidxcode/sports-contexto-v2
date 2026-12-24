import type { Bones, Vec3 } from "../contract";
import { bendArm } from "./arms";
import { ballBefore, carry, holderOf, palmPoint, type Shift } from "./ball";
import { girthOf, type Girth } from "./bones";
import type { BallGoal, FootGoal, HandGoal } from "./goals";
import { bendLeg, ceiling, footGoal, type Step } from "./legs";
import { STRAIGHT } from "./limb";
import { add, lerp, mix, q4, qBody, qMix, qRotate, reach, set, UP, v3, type Q4, type V3 } from "./math";
import type { OpenRig } from "./rig";
import { look, type Between, type Track } from "./track";

export { palmPoint, tipPoint, type Shift } from "./ball";

/** Goals in, skeleton out. Order: hips and spine, legs from the floor up, shoulders, arms, ball. */

const slot = <T>(): Between<T> => ({ from: null as T, to: null as T, share: 0, line: [], index: 0 });
const now = { hips: slot<Vec3>(), lift: slot<number>(), pelvis: slot<Vec3>(), chest: slot<Vec3>(), head: slot<Vec3>(), shrug: slot<Vec3>(), handL: slot<HandGoal>(), handR: slot<HandGoal>(), ball: slot<BallGoal | null>() };
const LEFT: Step = { goal: slot<FootGoal>(), ankle: v3(), turn: q4() };
const RIGHT: Step = { goal: slot<FootGoal>(), ankle: v3(), turn: q4() };
const body = v3();
const shrug = v3();
const offset = v3();
const spot = v3();
const palm = v3();

function trunk(rig: OpenRig): void {
  const { bones, at, turn } = rig;
  qMix(turn.hips, turn.chest, 0.5, turn.waist);
  reach(at.hips, qRotate(turn.hips, UP, offset), bones.waist, at.waist);
  reach(at.waist, qRotate(turn.waist, UP, offset), bones.spine, at.chest);
  reach(at.chest, qRotate(turn.chest, UP, offset), bones.chest, at.neck);
  qMix(turn.chest, turn.head, 0.5, turn.neck);
  reach(at.neck, qRotate(turn.neck, UP, offset), bones.neck, at.head);
}

function hipJoints({ bones, at, turn }: OpenRig): void {
  add(at.hips, qRotate(turn.hips, set(offset, bones.hips / 2, 0, 0), offset), at.hipL);
  add(at.hips, qRotate(turn.hips, set(offset, -bones.hips / 2, 0, 0), offset), at.hipR);
}

function arm(side: "L" | "R", rig: OpenRig, girth: Girth, shift: Shift, ball: V3 | null): void {
  if (side === "L") rig.handL = bendArm("L", now.handL, shrug[0], rig, girth, shift, ball);
  else rig.handR = bendArm("R", now.handR, shrug[1], rig, girth, shift, ball);
}

function twist(goal: Between<Vec3>, out: Q4): void {
  lerp(goal.from, goal.to, goal.share, spot);
  qBody(spot[0], spot[1], spot[2], out);
}

/**
 * One pose. `shift` says how far the whole cut-out has moved from its starting place: feet, rim and court are fixed, so they slide the other way
 * in the figure's own space.
 */
export function solve(track: Track, step: number, bones: Bones, shift: Shift, rig: OpenRig): void {
  const { at, turn } = rig;
  rig.bones = bones;
  look(track.hips, step, now.hips);
  look(track.lift, step, now.lift);
  look(track.pelvis, step, now.pelvis);
  look(track.chest, step, now.chest);
  look(track.head, step, now.head);
  look(track.shrug, step, now.shrug);
  look(track.handL, step, now.handL);
  look(track.handR, step, now.handR);
  look(track.footL, step, LEFT.goal);
  look(track.footR, step, RIGHT.goal);
  look(track.ball, step, now.ball);

  const leg = bones.thigh + bones.shin;
  lerp(now.hips.from, now.hips.to, now.hips.share, body);
  set(at.hips, body[0] - shift.x, body[1] + mix(now.lift.from, now.lift.to, now.lift.share) - shift.y, body[2] - shift.z);
  twist(now.pelvis, turn.hips);
  twist(now.chest, turn.chest);
  twist(now.head, turn.head);
  hipJoints(rig);
  footGoal("L", LEFT, rig, shift, leg);
  footGoal("R", RIGHT, rig, shift, leg);
  const long = leg * STRAIGHT;
  const top = Math.min(ceiling(LEFT, at.hipL, at.hips[1], long), ceiling(RIGHT, at.hipR, at.hips[1], long));
  if (at.hips[1] > top) {
    at.hips[1] = top;
    hipJoints(rig);
    footGoal("L", LEFT, rig, shift, leg);
    footGoal("R", RIGHT, rig, shift, leg);
  }
  bendLeg("L", LEFT, rig, shift);
  bendLeg("R", RIGHT, rig, shift);
  trunk(rig);

  lerp(now.shrug.from, now.shrug.to, now.shrug.share, shrug);
  const girth = girthOf(bones);
  /* The hand that carries the ball goes first, so the other one can find it. So does an arm that the other hand holds on to. */
  const free = ballBefore(now.ball, rig, shift);
  const holder = holderOf(now.ball);
  const [first, second] = holder === "L" || (!holder && now.handR.from.on === "arm") ? (["L", "R"] as const) : (["R", "L"] as const);
  arm(first, rig, girth, shift, free);
  arm(second, rig, girth, shift, free ?? (holder ? palmPoint(rig, holder, palm) : null));
  carry(now.ball, rig, shift);
}
