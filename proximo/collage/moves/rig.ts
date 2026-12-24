import { JOINTS, type Bones, type HandShape, type Joint, type Quat, type Rig, type Side, type Vec3 } from "../contract";
import { copy, q4, qCopy, v3, type Q4, type V3 } from "./math";

/** A rig as the solver sees it: the same object as the contract's `Rig`, but writable. */
export interface OpenBall { at: V3; turn: Q4; held: Side | "both" | null }
export interface OpenRig {
  bones: Bones;
  at: Record<Joint, V3>;
  turn: Record<Joint, Q4>;
  handL: HandShape;
  handR: HandShape;
  ball: OpenBall | null;
}

/** The ball of a rig that has none at the moment, kept so that picking it up again makes no garbage. */
const spare = new WeakMap<object, OpenBall>();

export function emptyRig(bones: Bones): Rig {
  const at = {} as Record<Joint, V3>;
  const turn = {} as Record<Joint, Q4>;
  for (const joint of JOINTS) { at[joint] = v3(); turn[joint] = q4(); }
  return { bones, at, turn, handL: "relaxed", handR: "relaxed", ball: null };
}

const open = new WeakSet<object>();
/** Anybody may hand us a rig to write into, also one made of frozen or missing parts. */
export function openRig(rig: Rig | undefined, bones: Bones): OpenRig {
  if (!rig) { const fresh = emptyRig(bones); open.add(fresh); return fresh as unknown as OpenRig; }
  if (!open.has(rig)) {
    const loose = rig as { at?: Record<Joint, Vec3>; turn?: Record<Joint, Quat> };
    const fresh = emptyRig(bones);
    if (!loose.at || !loose.turn || JOINTS.some((joint) => !Array.isArray(loose.at?.[joint]) || !Array.isArray(loose.turn?.[joint]) || Object.isFrozen(loose.at?.[joint])) || loose.at.hipL === loose.at.hipR || new Set(Object.values(loose.turn)).size < JOINTS.length) {
      rig.at = fresh.at;
      rig.turn = fresh.turn;
    }
    open.add(rig);
  }
  return rig as unknown as OpenRig;
}

export function ballOf(rig: OpenRig): OpenBall {
  let ball = rig.ball ?? spare.get(rig);
  if (!ball) { ball = { at: v3(), turn: q4(), held: null }; }
  spare.set(rig, ball);
  rig.ball = ball;
  return ball;
}
export function dropBall(rig: OpenRig): void {
  if (rig.ball) spare.set(rig, rig.ball);
  rig.ball = null;
}

export function copyRig(from: OpenRig, to: OpenRig): void {
  to.bones = from.bones;
  for (const joint of JOINTS) { copy(from.at[joint], to.at[joint]); qCopy(from.turn[joint], to.turn[joint]); }
  to.handL = from.handL;
  to.handR = from.handR;
  if (!from.ball) { dropBall(to); return; }
  const ball = ballOf(to);
  copy(from.ball.at, ball.at);
  qCopy(from.ball.turn, ball.turn);
  ball.held = from.ball.held;
}

const PAIRS: readonly (readonly [Joint, Joint])[] = [
  ["shoulderL", "shoulderR"], ["elbowL", "elbowR"], ["wristL", "wristR"], ["hipL", "hipR"], ["kneeL", "kneeR"], ["ankleL", "ankleR"], ["toeL", "toeR"],
];
const MIDDLE: readonly Joint[] = ["hips", "waist", "chest", "neck", "head"];
const flipAt = (at: V3): void => { at[0] = -at[0]; };
const flipTurn = (turn: Q4): void => { turn[1] = -turn[1]; turn[2] = -turn[2]; };

/** Left for right, in place. A left-hander is the same move seen in a mirror. */
export function mirrorRig(rig: OpenRig): void {
  for (const joint of MIDDLE) { flipAt(rig.at[joint]); flipTurn(rig.turn[joint]); }
  for (const [left, right] of PAIRS) {
    const [at, turn] = [rig.at[left], rig.turn[left]];
    rig.at[left] = rig.at[right];
    rig.turn[left] = rig.turn[right];
    rig.at[right] = at;
    rig.turn[right] = turn;
    flipAt(rig.at[left]); flipTurn(rig.turn[left]);
    flipAt(rig.at[right]); flipTurn(rig.turn[right]);
  }
  const shape = rig.handL;
  rig.handL = rig.handR;
  rig.handR = shape;
  if (rig.ball) {
    flipAt(rig.ball.at);
    flipTurn(rig.ball.turn);
    if (rig.ball.held === "L") rig.ball.held = "R";
    else if (rig.ball.held === "R") rig.ball.held = "L";
  }
}
