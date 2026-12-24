import type { Rig } from "../contract";
import { bendLimb } from "./limb";
import { add, copy, lerp, qCopy, qMix, qRotate, reach, set, sub, UP, v3 } from "./math";
import { ballOf, dropBall, openRig, type OpenRig } from "./rig";

const pole = v3();
const other = v3();

/** Which way a bent middle joint points, away from the straight line between the ends. */
function bendOf(rig: OpenRig, root: "shoulderL" | "shoulderR" | "hipL" | "hipR", middle: "elbowL" | "elbowR" | "kneeL" | "kneeR", front: 1 | -1, out: typeof pole): typeof pole {
  qRotate(rig.turn[root], set(out, 0, 0, front), out);
  void middle;
  return out;
}

/** A pose between two poses of the same body. Bones keep their length, joints turn, hands and feet glide. */
export function between(from: Rig, to: Rig, share: number, into: Rig): Rig {
  const [a, b, rig] = [from as unknown as OpenRig, to as unknown as OpenRig, openRig(into, to.bones)];
  const { bones } = b;
  const t = Math.min(1, Math.max(0, share));
  rig.bones = bones;
  const { at, turn } = rig;
  for (const joint of ["hips", "waist", "chest", "neck", "head"] as const) qMix(a.turn[joint], b.turn[joint], t, turn[joint]);
  lerp(a.at.hips, b.at.hips, t, at.hips);
  reach(at.hips, qRotate(turn.hips, UP, other), bones.waist, at.waist);
  reach(at.waist, qRotate(turn.waist, UP, other), bones.spine, at.chest);
  reach(at.chest, qRotate(turn.chest, UP, other), bones.chest, at.neck);
  reach(at.neck, qRotate(turn.neck, UP, other), bones.neck, at.head);
  for (const [hip, knee, ankle, toe, sign] of [["hipL", "kneeL", "ankleL", "toeL", 1], ["hipR", "kneeR", "ankleR", "toeR", -1]] as const) {
    add(at.hips, qRotate(turn.hips, set(other, (sign * bones.hips) / 2, 0, 0), other), at[hip]);
    lerp(a.at[ankle], b.at[ankle], t, at[ankle]);
    lerp(bendOf(a, hip, knee, 1, pole), bendOf(b, hip, knee, 1, other), t, pole);
    bendLimb(at[hip], at[ankle], bones.thigh, bones.shin, pole, 1, at[knee], turn[hip], turn[knee]);
    qMix(a.turn[ankle], b.turn[ankle], t, turn[ankle]);
    qMix(a.turn[toe], b.turn[toe], t, turn[toe]);
    qRotate(turn[ankle], set(other, 0, -bones.ankle * 0.64, bones.foot * 0.43), other);
    add(at[ankle], other, at[toe]);
  }
  for (const [shoulder, elbow, wrist] of [["shoulderL", "elbowL", "wristL"], ["shoulderR", "elbowR", "wristR"]] as const) {
    /* The shoulder joint rides on the chest, so it is blended in the chest's own space. */
    sub(a.at[shoulder], a.at.neck, pole);
    sub(b.at[shoulder], b.at.neck, other);
    const long = Math.hypot(other[0], other[1], other[2]);
    lerp(pole, other, t, pole);
    const now = Math.hypot(pole[0], pole[1], pole[2]) || 1;
    reach(at.neck, pole, long / now, at[shoulder]);
    lerp(sub(a.at[wrist], a.at[shoulder], pole), sub(b.at[wrist], b.at[shoulder], other), t, pole);
    add(at[shoulder], pole, at[wrist]);
    lerp(bendOf(a, shoulder, elbow, -1, pole), bendOf(b, shoulder, elbow, -1, other), t, pole);
    bendLimb(at[shoulder], at[wrist], bones.upperArm, bones.forearm, pole, -1, at[elbow], turn[shoulder], turn[elbow]);
    qMix(a.turn[wrist], b.turn[wrist], t, turn[wrist]);
  }
  const near = t < 0.5 ? a : b;
  rig.handL = near.handL;
  rig.handR = near.handR;
  if (!near.ball) { dropBall(rig); return rig as unknown as Rig; }
  const [first, second] = [a.ball ?? near.ball, b.ball ?? near.ball];
  const held = near.ball.held;
  const ball = ballOf(rig);
  if (first === second) { copy(first.at, ball.at); qCopy(first.turn, ball.turn); } else { lerp(first.at, second.at, t, ball.at); qMix(first.turn, second.turn, t, ball.turn); }
  ball.held = held;
  return rig as unknown as Rig;
}
