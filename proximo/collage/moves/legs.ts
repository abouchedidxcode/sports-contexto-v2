import type { Bones } from "../contract";
import type { Shift } from "./ball";
import { FOOT, TOE_HEIGHT } from "./bones";
import type { FootGoal } from "./goals";
import { bendLimb } from "./limb";
import { add, copy, FRONT, lerp, mix, q4, qAxis, qCopy, qMix, qMul, qRotate, set, UP, v3, type Q4, type V3 } from "./math";
import type { OpenRig } from "./rig";
import type { Between } from "./track";

/** Feet, knees and what the floor allows the hips to do. */

const RIGHT = [1, 0, 0] as const;
const JOINTS = { L: ["hipL", "kneeL", "ankleL", "toeL"], R: ["hipR", "kneeR", "ankleR", "toeR"] } as const;
const offset = v3();
const ankleFrom = v3();
const ankleTo = v3();
const pole = v3();
const poleTo = v3();
const turnA = q4();
const turnB = q4();

/** One leg as it is being worked out. */
export interface Step { goal: Between<FootGoal>; ankle: V3; turn: Q4 }

/** Where the ankle is when the foot stands on the floor like this, and how the foot is turned. */
function standOn(goal: FootGoal, sign: 1 | -1, bones: Bones, shift: Shift, ankle: V3, turn: Q4): void {
  qAxis(UP, goal.yaw * sign, turn);
  qMul(turn, qAxis(RIGHT, goal.heel, turnB), turn);
  if (goal.roll !== 0) qMul(turn, qAxis(FRONT, -goal.roll * sign, turnB), turn);
  const toe = bones.ankle * TOE_HEIGHT;
  set(ankle, goal.at[0] - shift.x, goal.at[1] - shift.y + toe, goal.at[2] - shift.z);
  if (goal.heel >= 0) { add(ankle, qRotate(turn, set(offset, 0, bones.ankle - toe, -FOOT.ball * bones.foot), offset), ankle); return; }
  /* Toes up: the foot rocks on its heel, which stays where it would be with the foot flat. */
  qAxis(UP, goal.yaw * sign, turnB);
  add(ankle, qRotate(turnB, set(offset, 0, -toe, -(FOOT.ball + FOOT.heel) * bones.foot), offset), ankle);
  add(ankle, qRotate(turn, set(offset, 0, bones.ankle, FOOT.heel * bones.foot), offset), ankle);
}

function place(goal: FootGoal, sign: 1 | -1, rig: OpenRig, shift: Shift, long: number, out: V3, turn: Q4): void {
  if (goal.floor) { standOn(goal, sign, rig.bones, shift, out, turn); return; }
  const hip = sign === 1 ? rig.at.hipL : rig.at.hipR;
  set(out, hip[0] + sign * goal.at[0] * long, hip[1] + goal.at[1] * long, hip[2] + goal.at[2] * long);
}

/** A foot on its way between two footprints. */
const step = { floor: true, at: [0, 0, 0] as [number, number, number], yaw: 0, heel: 0, roll: 0, knee: null };
function footprint(from: FootGoal, to: FootGoal, share: number): FootGoal {
  for (const axis of [0, 1, 2] as const) step.at[axis] = mix(from.at[axis], to.at[axis], share);
  step.yaw = mix(from.yaw, to.yaw, share);
  step.heel = mix(from.heel, to.heel, share);
  step.roll = mix(from.roll, to.roll, share);
  return step;
}

/** Where the ankle wants to be. A foot that goes from one place on the floor to another is lifted over it, one that only turns or tips stays where it is. */
export function footGoal(side: "L" | "R", leg: Step, rig: OpenRig, shift: Shift, long: number): void {
  const sign = side === "L" ? 1 : -1;
  const { from, to, share } = leg.goal;
  if (share > 0 && from.floor && to.floor) {
    place(footprint(from, to, share), sign, rig, shift, long, leg.ankle, leg.turn);
    const far = Math.hypot(to.at[0] - from.at[0], to.at[2] - from.at[2]);
    if (far > 0.02) leg.ankle[1] += Math.sin(share * Math.PI) * Math.min(0.2 * long, 0.03 + far * 0.3);
    return;
  }
  place(from, sign, rig, shift, long, ankleFrom, leg.turn);
  if (share === 0 || from === to) { copy(ankleFrom, leg.ankle); return; }
  place(to, sign, rig, shift, long, ankleTo, turnA);
  lerp(ankleFrom, ankleTo, share, leg.ankle);
  if (to.floor) qCopy(turnA, leg.turn);
}

/** Highest the hips may be so that a standing leg still reaches the floor. */
export function ceiling({ goal, ankle }: Step, hip: V3, hipsY: number, long: number): number {
  const weight = (goal.from.floor ? 1 - goal.share : 0) + (goal.to.floor ? goal.share : 0);
  if (weight < 0.999) return Infinity;
  const aside = Math.hypot(hip[0] - ankle[0], hip[2] - ankle[2]);
  return ankle[1] + Math.sqrt(Math.max(0.01, long * long - aside * aside)) - (hip[1] - hipsY);
}

export function bendLeg(side: "L" | "R", step: Step, rig: OpenRig, shift: Shift): void {
  const { bones, at, turn } = rig;
  const { goal, ankle } = step;
  const { from, to, share } = goal;
  const sign = side === "L" ? 1 : -1;
  const [hipName, kneeName, ankleName, toeName] = JOINTS[side];
  kneePole(from, sign, rig, pole);
  if (share > 0) lerp(pole, kneePole(to, sign, rig, poleTo), share, pole);
  copy(ankle, at[ankleName]);
  const air = (from.floor ? 0 : 1 - share) + (to.floor ? 0 : share);
  for (let round = 0; ; round++) {
    bendLimb(at[hipName], at[ankleName], bones.thigh, bones.shin, pole, 1, at[kneeName], turn[hipName], turn[kneeName]);
    if (air === 0) { qCopy(step.turn, turn[ankleName]); break; }
    /* A foot in the air follows the shin, a standing foot follows the floor. */
    const toes = from.floor ? to.heel : to.floor ? from.heel : mix(from.heel, to.heel, share);
    const out = from.floor ? to.yaw : to.floor ? from.yaw : mix(from.yaw, to.yaw, share);
    qMul(turn[kneeName], qAxis(UP, out * sign, turnB), turnA);
    qMul(turnA, qAxis(RIGHT, toes, turnB), turnA);
    qMix(step.turn, turnA, air, turn[ankleName]);
    const under = lowest(rig, ankleName) + shift.y;
    /* The last round only bends, so no shin is ever left too long. */
    if (under >= -0.001 || round === 3) break;
    at[ankleName][1] -= under;
  }
  const lifted = (from.floor ? Math.max(0, from.heel) * (1 - share) : 0) + (to.floor ? Math.max(0, to.heel) * share : 0);
  add(at[ankleName], qRotate(turn[ankleName], set(offset, 0, -bones.ankle * (1 - TOE_HEIGHT), FOOT.ball * bones.foot), offset), at[toeName]);
  qMul(turn[ankleName], qAxis(RIGHT, -lifted, turnB), turn[toeName]);
}

/** A knee looks over its toes when the foot stands, and follows the pelvis when the leg is free. */
function kneePole(goal: FootGoal, sign: 1 | -1, rig: OpenRig, out: V3): V3 {
  if (goal.knee) return set(out, sign * goal.knee[0], goal.knee[1], goal.knee[2]);
  qRotate(rig.turn.hips, set(offset, sign * 0.14, 0, 1), out);
  if (!goal.floor) return out;
  const yaw = (goal.yaw * sign * Math.PI) / 180;
  return set(out, out[0] * 0.5 + Math.sin(yaw), out[1] * 0.5, out[2] * 0.5 + Math.cos(yaw));
}

/** Height of the lowest point of the sole. */
function lowest(rig: OpenRig, ankle: "ankleL" | "ankleR"): number {
  const { bones, at, turn } = rig;
  const heel = qRotate(turn[ankle], set(offset, 0, -bones.ankle, -FOOT.heel * bones.foot), offset)[1];
  const tip = qRotate(turn[ankle], set(offset, 0, -bones.ankle * 0.82, (FOOT.ball + FOOT.toes) * bones.foot), offset)[1];
  return at[ankle][1] + Math.min(heel, tip);
}
