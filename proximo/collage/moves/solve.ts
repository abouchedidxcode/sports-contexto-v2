import type { Bones } from "../contract";
import { BALL_RADIUS, FOOT, girthOf, SHOULDER_DROP, TOE_HEIGHT, type Girth } from "./bones";
import type { BallGoal, FootGoal, HandGoal } from "./goals";
import { handTurn, handTarget, pullShoulder } from "./hand";
import { bendLimb, STRAIGHT } from "./limb";
import { add, copy, FRONT, lerp, mix, q4, qAxis, qBody, qMix, qMul, qRotate, reach, set, sub, UP, v3, type Q4, type V3 } from "./math";
import { ballOf, dropBall, type OpenRig } from "./rig";
import { look, type Between, type Track } from "./track";

/** Goals in, skeleton out. Order: hips and spine, legs from the floor up, shoulders, arms, ball. */

const between = <T>(): Between<T> => ({ from: null as T, to: null as T, share: 0, line: [], index: 0 });
const [hipsNow, liftNow, pelvisNow, chestNow, headNow, shrugNow] = [between<Readonly<V3>>(), between<number>(), between<Readonly<V3>>(), between<Readonly<V3>>(), between<Readonly<V3>>(), between<Readonly<V3>>()];
const footNow = { L: between<FootGoal>(), R: between<FootGoal>() };
const handNow = { L: between<HandGoal>(), R: between<HandGoal>() };
const ballNow = between<BallGoal | null>();

const RIGHT = [1, 0, 0] as const;
const body = v3();
const shrug = v3();
const turnA = q4();
const turnB = q4();
const spot = v3();
const offset = v3();
const pole = v3();
const poleB = v3();
const goalA = v3();
const goalB = v3();
const ankleL = v3();
const ankleR = v3();
const footTurn = { L: q4(), R: q4() };
const mid = v3();

export interface Shift { x: number; y: number; z: number }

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
  const sole = (FOOT.ball + FOOT.heel) * bones.foot;
  add(ankle, qRotate(turnB, set(offset, 0, -toe, -sole), offset), ankle);
  add(ankle, qRotate(turn, set(offset, 0, bones.ankle, FOOT.heel * bones.foot), offset), ankle);
}

function footGoal(side: "L" | "R", rig: OpenRig, shift: Shift, leg: number, ankle: V3): void {
  const sign = side === "L" ? 1 : -1;
  const { from, to, share } = footNow[side];
  const { bones } = rig;
  const place = (goal: FootGoal, out: V3, turn: Q4): void => {
    if (goal.floor) { standOn(goal, sign, bones, shift, out, turn); return; }
    const hip = side === "L" ? rig.at.hipL : rig.at.hipR;
    set(out, hip[0] + sign * goal.at[0] * leg, hip[1] + goal.at[1] * leg, hip[2] + goal.at[2] * leg);
  };
  place(from, goalA, footTurn[side]);
  if (share === 0 || from === to) { copy(goalA, ankle); return; }
  place(to, goalB, turnA);
  lerp(goalA, goalB, share, ankle);
  if (from.floor && to.floor) {
    qMix(footTurn[side], turnA, share, footTurn[side]);
    const far = Math.hypot(goalB[0] - goalA[0], goalB[2] - goalA[2]);
    ankle[1] += Math.sin(share * Math.PI) * Math.min(0.2 * leg, far * 0.32);
  } else if (to.floor) qCopyInto(turnA, footTurn[side]);
}
const qCopyInto = (from: Q4, to: Q4): void => { to[0] = from[0]; to[1] = from[1]; to[2] = from[2]; to[3] = from[3]; };

/** Highest the hips may be so that a standing leg still reaches the floor. */
function ceiling(goal: Between<FootGoal>, ankle: V3, hip: V3, hipsY: number, long: number): number {
  const weight = (goal.from.floor ? 1 - goal.share : 0) + (goal.to.floor ? goal.share : 0);
  if (weight < 0.999) return Infinity;
  const aside = Math.hypot(hip[0] - ankle[0], hip[2] - ankle[2]);
  return ankle[1] + Math.sqrt(Math.max(0.01, long * long - aside * aside)) - (hip[1] - hipsY);
}

function legs(rig: OpenRig, shift: Shift, leg: number): void {
  const { bones, at, turn } = rig;
  for (const side of ["L", "R"] as const) {
    const sign = side === "L" ? 1 : -1;
    const ankle = side === "L" ? ankleL : ankleR;
    const goal = footNow[side];
    const [hipName, kneeName, ankleName, toeName] = side === "L" ? (["hipL", "kneeL", "ankleL", "toeL"] as const) : (["hipR", "kneeR", "ankleR", "toeR"] as const);
    kneePole(goal.from, sign, rig, pole);
    if (goal.share > 0) lerp(pole, kneePole(goal.to, sign, rig, poleB), goal.share, pole);
    copy(ankle, at[ankleName]);
    for (let i = 0; i < 2; i++) {
      bendLimb(at[hipName], at[ankleName], bones.thigh, bones.shin, pole, 1, at[kneeName], turn[hipName], turn[kneeName]);
      /* A foot in the air follows the shin, a standing foot follows the floor. */
      const air = (goal.from.floor ? 0 : 1 - goal.share) + (goal.to.floor ? 0 : goal.share);
      if (air > 0) {
        const toes = goal.from.floor ? goal.to.heel : goal.to.floor ? goal.from.heel : mix(goal.from.heel, goal.to.heel, goal.share);
        const out = goal.from.floor ? goal.to.yaw : goal.to.floor ? goal.from.yaw : mix(goal.from.yaw, goal.to.yaw, goal.share);
        qMul(turn[kneeName], qAxis(UP, out * sign, turnB), turnA);
        qMul(turnA, qAxis(RIGHT, toes, turnB), turnA);
        qMix(footTurn[side], turnA, air, turn[ankleName]);
      } else qCopyInto(footTurn[side], turn[ankleName]);
      const under = lowest(rig, ankleName) + shift.y;
      if (air === 0 || under >= 0 || i === 1) break;
      at[ankleName][1] -= under;
    }
    const heel = goal.share === 0 ? goal.from : goal.share > 0.5 ? goal.to : goal.from;
    toes(rig, ankleName, toeName, heel.floor ? Math.max(0, mix(goal.from.floor ? goal.from.heel : 0, goal.to.floor ? goal.to.heel : 0, goal.share)) : 0);
  }
}

function kneePole(goal: FootGoal, sign: 1 | -1, rig: OpenRig, out: V3): V3 {
  if (goal.knee) return set(out, sign * goal.knee[0], goal.knee[1], goal.knee[2]);
  qRotate(rig.turn.hips, set(offset, sign * 0.14, 0, 1), out);
  const yaw = (goal.yaw * sign * Math.PI) / 180;
  return set(out, out[0] * 0.5 + Math.sin(yaw), out[1] * 0.5, out[2] * 0.5 + Math.cos(yaw));
}

/** Lowest point of the sole. */
function lowest(rig: OpenRig, ankle: "ankleL" | "ankleR"): number {
  const { bones, at, turn } = rig;
  const heel = qRotate(turn[ankle], set(offset, 0, -bones.ankle, -FOOT.heel * bones.foot), offset)[1];
  const ball = qRotate(turn[ankle], set(offset, 0, -bones.ankle, FOOT.ball * bones.foot), offset)[1];
  return at[ankle][1] + Math.min(heel, ball);
}

function toes(rig: OpenRig, ankle: "ankleL" | "ankleR", toe: "toeL" | "toeR", heel: number): void {
  const { bones, at, turn } = rig;
  add(at[ankle], qRotate(turn[ankle], set(offset, 0, -bones.ankle * (1 - TOE_HEIGHT), FOOT.ball * bones.foot), offset), at[toe]);
  qMul(turn[ankle], qAxis(RIGHT, -heel, turnB), turn[toe]);
}

function trunk(rig: OpenRig): void {
  const { bones, at, turn } = rig;
  qMix(turn.hips, turn.chest, 0.5, turn.waist);
  reach(at.hips, qRotate(turn.hips, UP, offset), bones.waist, at.waist);
  reach(at.waist, qRotate(turn.waist, UP, offset), bones.spine, at.chest);
  reach(at.chest, qRotate(turn.chest, UP, offset), bones.chest, at.neck);
  qMix(turn.chest, turn.head, 0.5, turn.neck);
  reach(at.neck, qRotate(turn.neck, UP, offset), bones.neck, at.head);
}

const hipJoints = ({ bones, at, turn }: OpenRig): void => {
  add(at.hips, qRotate(turn.hips, set(offset, bones.hips / 2, 0, 0), offset), at.hipL);
  add(at.hips, qRotate(turn.hips, set(offset, -bones.hips / 2, 0, 0), offset), at.hipR);
};

const twist = (goal: Between<Readonly<V3>>, out: Q4): void => { lerp(goal.from, goal.to, goal.share, spot); qBody(spot[0], spot[1], spot[2], out); };

/**
 * One pose. `shift` says how far the whole cut-out has moved from its starting place: feet, rim and court are fixed, so they slide the other way
 * in the figure's own space.
 */
export function solve(track: Track, step: number, bones: Bones, shift: Shift, rig: OpenRig): void {
  const girth: Girth = girthOf(bones);
  const { at, turn } = rig;
  rig.bones = bones;
  look(track.hips, step, hipsNow);
  look(track.lift, step, liftNow);
  for (const [line, now] of LINES) look(track[line], step, now);
  for (const side of ["L", "R"] as const) { look(track[side === "L" ? "footL" : "footR"], step, footNow[side]); look(track[side === "L" ? "handL" : "handR"], step, handNow[side]); }
  look(track.ball, step, ballNow);

  const leg = bones.thigh + bones.shin;
  lerp(hipsNow.from, hipsNow.to, hipsNow.share, body);
  const lift = mix(liftNow.from, liftNow.to, liftNow.share);
  set(at.hips, body[0] - shift.x, body[1] + lift - shift.y, body[2] - shift.z);
  twist(pelvisNow, turn.hips);
  twist(chestNow, turn.chest);
  twist(headNow, turn.head);
  hipJoints(rig);
  footGoal("L", rig, shift, leg, ankleL);
  footGoal("R", rig, shift, leg, ankleR);
  const top = Math.min(ceiling(footNow.L, ankleL, at.hipL, at.hips[1], leg * STRAIGHT), ceiling(footNow.R, ankleR, at.hipR, at.hips[1], leg * STRAIGHT));
  if (at.hips[1] > top) {
    at.hips[1] = top;
    hipJoints(rig);
    footGoal("L", rig, shift, leg, ankleL);
    footGoal("R", rig, shift, leg, ankleR);
  }
  legs(rig, shift, leg);
  trunk(rig);

  lerp(shrugNow.from, shrugNow.to, shrugNow.share, shrug);
  const ball = holding(rig, shift, step);
  for (const side of ["L", "R"] as const) {
    const sign = side === "L" ? 1 : -1;
    const { from, to, share } = handNow[side];
    const [shoulder, elbow, wrist] = side === "L" ? (["shoulderL", "elbowL", "wristL"] as const) : (["shoulderR", "elbowR", "wristR"] as const);
    pullShoulder(rig, sign, 0, 0, at[shoulder]);
    handTarget(from, sign, rig, girth, shift, ball, at[shoulder], goalA);
    if (share > 0) blendAround(at[shoulder], goalA, handTarget(to, sign, rig, girth, shift, ball, at[shoulder], goalB), share, goalA);
    pullShoulder(rig, sign, raised(rig, at[shoulder], goalA) + shrug[side === "L" ? 0 : 1], forward(rig, at[shoulder], goalA), at[shoulder]);
    elbowPole(from, sign, rig, at[shoulder], goalA, pole);
    if (share > 0) lerp(pole, elbowPole(to, sign, rig, at[shoulder], goalA, poleB), share, pole);
    copy(goalA, at[wrist]);
    bendLimb(at[shoulder], at[wrist], bones.upperArm, bones.forearm, pole, -1, at[elbow], turn[shoulder], turn[elbow]);
    qCopyInto(turn[elbow], turn[shoulder === "shoulderL" ? "wristL" : "wristR"]);
    handTurn(from, sign, rig, ball, at[wrist], turn[elbow], turnA);
    if (share > 0) qMix(turnA, handTurn(to, sign, rig, ball, at[wrist], turn[elbow], turnB), share, turnA);
    qCopyInto(turnA, turn[wrist]);
    const shape = share < 0.5 ? from.shape : to.shape;
    if (side === "L") rig.handL = shape; else rig.handR = shape;
  }
  carry(rig, shift);
}
const LINES = [["pelvis", pelvisNow], ["chest", chestNow], ["head", headNow], ["shrug", shrugNow]] as const;

/** From one place to another around the shoulder instead of through the chest, so hands move on arcs. */
function blendAround(shoulder: V3, from: V3, to: V3, share: number, out: V3): void {
  sub(from, shoulder, mid);
  sub(to, shoulder, offset);
  const [near, far] = [Math.hypot(mid[0], mid[1], mid[2]), Math.hypot(offset[0], offset[1], offset[2])];
  lerp(mid, offset, share, mid);
  const long = Math.hypot(mid[0], mid[1], mid[2]);
  const wish = mix(near, far, share);
  reach(shoulder, mid, long > wish * 0.25 ? wish / long : 1, out);
}

const raised = (rig: OpenRig, shoulder: V3, hand: V3): number => {
  sub(hand, shoulder, mid);
  qRotate(rig.turn.chest, UP, offset);
  const high = (mid[0] * offset[0] + mid[1] * offset[1] + mid[2] * offset[2]) / (Math.hypot(mid[0], mid[1], mid[2]) || 1);
  const share = Math.min(1, Math.max(0, (high + 0.45) / 1.4));
  return 30 * share * share * (3 - 2 * share);
};
const forward = (rig: OpenRig, shoulder: V3, hand: V3): number => {
  sub(hand, shoulder, mid);
  qRotate(rig.turn.chest, FRONT, offset);
  return 14 * ((mid[0] * offset[0] + mid[1] * offset[1] + mid[2] * offset[2]) / (rig.bones.upperArm + rig.bones.forearm));
};

/** Without a wish the elbow hangs back when the hand is low, down and out in front of the body, and out to the side when the hand is high. */
function elbowPole(goal: HandGoal, sign: 1 | -1, rig: OpenRig, shoulder: V3, hand: V3, out: V3): V3 {
  if (goal.elbow) return set(out, sign * goal.elbow[0], goal.elbow[1], goal.elbow[2]);
  const up = (hand[1] - shoulder[1]) / (rig.bones.upperArm + rig.bones.forearm);
  const low = Math.min(1, Math.max(0, (-up - 0.1) / 0.7));
  const high = Math.min(1, Math.max(0, (up - 0.1) / 0.6));
  const middle = 1 - low - high;
  return set(out, sign * (0.5 * low + 0.75 * middle + 1 * high), -0.1 * low - 0.8 * middle - 0.35 * high, -1 * low - 0.25 * middle + 0.1 * high);
}

const held = v3();
/** A ball that the hands follow is placed before the arms. */
function holding(rig: OpenRig, shift: Shift, step: number): V3 | null {
  const { from, to, share } = ballNow;
  const goal = from ?? to;
  if (!goal || step < 0) return null;
  const place = (one: BallGoal, out: V3): boolean => {
    if (one.on === "both") { const wide = rig.bones.shoulders; add(rig.at.chest, qRotate(rig.turn.chest, set(out, one.at[0] * wide, one.at[1] * wide, one.at[2] * wide), out), out); return true; }
    if (one.on === "court") { set(out, one.at[0] - shift.x, one.at[1] - shift.y, one.at[2] - shift.z); return true; }
    return false;
  };
  const first = from ? place(from, goalA) : false;
  const second = to ? place(to, goalB) : false;
  if (first && second) return lerp(goalA, goalB, share, held);
  if (first && share < 0.5) return copy(goalA, held);
  if (second && share >= 0.5) return copy(goalB, held);
  return first ? copy(goalA, held) : second ? copy(goalB, held) : null;
}

/** A ball that follows a hand is placed after the arms. */
function carry(rig: OpenRig, shift: Shift): void {
  const { from, to, share } = ballNow;
  if (!from && !to) { dropBall(rig); return; }
  if (!from || (!to && share >= 1)) { if (share < 1 || !to) { dropBall(rig); return; } }
  const place = (one: BallGoal, out: V3): void => {
    if (one.on === "L" || one.on === "R") { palmPoint(rig, one.on, out); return; }
    if (one.on === "both") { const wide = rig.bones.shoulders; add(rig.at.chest, qRotate(rig.turn.chest, set(out, one.at[0] * wide, one.at[1] * wide, one.at[2] * wide), out), out); return; }
    set(out, one.at[0] - shift.x, one.at[1] - shift.y, one.at[2] - shift.z);
  };
  const ball = ballOf(rig);
  const first = from ?? (to as BallGoal);
  const second = to ?? first;
  place(first, goalA);
  if (share > 0 && second !== first) lerp(goalA, (place(second, goalB), goalB), share, goalA);
  copy(goalA, ball.at);
  qAxis(RIGHT, mix(first.roll, second.roll, share), ball.turn);
  const now = share < 1 ? first : second;
  ball.held = !now.held ? null : now.on === "L" || now.on === "R" ? now.on : now.on === "both" ? "both" : null;
}

/** Middle of a ball that lies in this palm. */
export function palmPoint(rig: OpenRig, side: "L" | "R", out: V3): V3 {
  const [wrist, sign] = side === "L" ? (["wristL", -1] as const) : (["wristR", 1] as const);
  const { bones, at, turn } = rig;
  qRotate(turn[wrist], set(out, sign * (BALL_RADIUS + bones.hand * 0.1), -0.55 * bones.hand, 0), out);
  return add(at[wrist], out, out);
}
export { SHOULDER_DROP };
