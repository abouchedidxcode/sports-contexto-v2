import type { HandShape } from "../contract";
import type { Shift } from "./ball";
import { BALL_RADIUS, HEAD_RISE, type Girth } from "./bones";
import type { HandGoal } from "./goals";
import { handTarget, handTurn, palmOnBall, pullShoulder } from "./hand";
import { bendLimb } from "./limb";
import { copy, FRONT, lerp, mix, q4, qCopy, qMix, qRotate, reach, set, sub, UP, v3, type V3 } from "./math";
import type { OpenRig } from "./rig";
import type { Between } from "./track";

/** Shoulders, elbows and hands, once the trunk stands. */

const JOINTS = { L: ["shoulderL", "elbowL", "wristL"], R: ["shoulderR", "elbowR", "wristR"] } as const;
const wish = v3();
const other = v3();
const line = v3();
const offset = v3();
const pole = v3();
const poleTo = v3();
const turnA = q4();
const turnB = q4();

/** A hand that goes from one place on the ball to another slides over the leather, it does not take the short way through it. */
const sliding: HandGoal = { on: "ball", at: [0, 0, 0], fingers: null, palm: null, elbow: null, rides: false, behind: false, shape: "hold" };
const slidAt = v3();
const slidFingers = v3();
function slid(from: HandGoal, to: HandGoal, share: number): HandGoal {
  sliding.at = lerp(from.at, to.at, share, slidAt);
  sliding.fingers = from.fingers && to.fingers ? lerp(from.fingers, to.fingers, share, slidFingers) : share < 0.5 ? from.fingers : to.fingers;
  return sliding;
}

export function bendArm(side: "L" | "R", goal: Between<HandGoal>, shrug: number, rig: OpenRig, girth: Girth, shift: Shift, ball: V3 | null): HandShape {
  const { bones, at, turn } = rig;
  const sign = side === "L" ? 1 : -1;
  const { from, to, share } = goal;
  const slides = share > 0 && from !== to && from.on === "ball" && to.on === "ball";
  const [first, blend] = slides ? [slid(from, to, share), 0] : [from, share];
  const [shoulderName, elbowName, wristName] = JOINTS[side];
  const shoulder = pullShoulder(rig, sign, 0, 0, at[shoulderName]);
  handTarget(first, sign, rig, girth, shift, ball, shoulder, wish);
  if (blend > 0) blendAround(shoulder, wish, handTarget(to, sign, rig, girth, shift, ball, shoulder, other), blend, wish);
  pullShoulder(rig, sign, raised(rig, shoulder, wish) + shrug, forward(rig, shoulder, wish), shoulder);
  elbowPole(from, sign, rig, shoulder, wish, pole);
  if (share > 0) lerp(pole, elbowPole(to, sign, rig, shoulder, wish, poleTo), share, pole);
  const seen = (from.behind ? 0 : 1 - share) + (to.behind ? 0 : share);
  if (seen > 0 && from.on !== "court" && to.on !== "court") clearHead(rig, shoulder, wish, from.shape === "palm" || to.shape === "palm", seen);
  const wrist = copy(wish, at[wristName]);
  bendLimb(shoulder, wrist, bones.upperArm, bones.forearm, pole, -1, at[elbowName], turn[shoulderName], turn[elbowName]);
  const forearm = turn[elbowName];
  qCopy(forearm, turn[wristName]);
  handTurn(first, sign, rig, forearm, turnA);
  if (blend > 0) qMix(turnA, handTurn(to, sign, rig, forearm, turnB), blend, turnA);
  else if (first.on === "ball" && ball) {
    /* A wrist that cannot bend that far turns the palm away from the ball: the arm brings it back. */
    for (let round = 0; round < 2; round++) {
      palmOnBall(first, sign, rig, ball, turnA, wrist);
      bendLimb(shoulder, wrist, bones.upperArm, bones.forearm, pole, -1, at[elbowName], turn[shoulderName], turn[elbowName]);
      handTurn(first, sign, rig, forearm, turnA);
    }
  }
  qCopy(turnA, turn[wristName]);
  return share < 0.5 ? from.shape : to.shape;
}

/** The photo head lies in front of everything. A hand that would end behind it swings out around the shoulder to its edge, in the plane of the picture. */
function clearHead(rig: OpenRig, shoulder: V3, wrist: V3, ball: boolean, share: number): void {
  const { bones, at, turn } = rig;
  reach(at.head, qRotate(turn.head, UP, offset), (HEAD_RISE - 0.5) * bones.head, offset);
  const room = ball ? BALL_RADIUS * 0.55 : bones.hand * 0.3;
  const [wide, high] = [bones.head * 0.38 + room, bones.head * 0.5 + room];
  /* The middle of the hand, or of the ball in it, goes on from the wrist about the way the arm points. */
  const on = ball ? bones.hand * 0.5 + BALL_RADIUS * 0.5 : bones.hand * 0.4;
  sub(wrist, shoulder, line);
  const long = Math.hypot(line[0], line[1], line[2]) || 1;
  for (let round = 0; round < 3; round++) {
    const [x, y] = [shoulder[0] + line[0] * (1 + on / long) - offset[0], shoulder[1] + line[1] * (1 + on / long) - offset[1]];
    const near = Math.hypot(x / wide, y / high);
    if (near >= 1 || near < 1e-4) break;
    const push = (1 / near - 1) * share;
    set(line, line[0] + x * push, line[1] + y * push, line[2]);
    const now = Math.hypot(line[0], line[1], line[2]) || 1;
    set(line, (line[0] / now) * long, (line[1] / now) * long, (line[2] / now) * long);
  }
  set(wrist, shoulder[0] + line[0], shoulder[1] + line[1], shoulder[2] + line[2]);
}

/** From one place to another around the shoulder instead of through the chest, so hands move on arcs. */
function blendAround(shoulder: V3, from: V3, to: V3, share: number, out: V3): void {
  sub(from, shoulder, line);
  sub(to, shoulder, offset);
  const [near, far] = [Math.hypot(line[0], line[1], line[2]), Math.hypot(offset[0], offset[1], offset[2])];
  lerp(line, offset, share, line);
  const long = Math.hypot(line[0], line[1], line[2]);
  const arc = mix(near, far, share);
  reach(shoulder, line, long > arc * 0.25 ? arc / long : 1, out);
}

/** The collarbone rises with the arm, up to 30 degrees, and comes forward with a reach. */
function raised(rig: OpenRig, shoulder: V3, hand: V3): number {
  sub(hand, shoulder, line);
  qRotate(rig.turn.chest, UP, offset);
  const high = (line[0] * offset[0] + line[1] * offset[1] + line[2] * offset[2]) / (Math.hypot(line[0], line[1], line[2]) || 1);
  const share = Math.min(1, Math.max(0, (high + 0.45) / 1.4));
  return 30 * share * share * (3 - 2 * share);
}
function forward(rig: OpenRig, shoulder: V3, hand: V3): number {
  sub(hand, shoulder, line);
  qRotate(rig.turn.chest, FRONT, offset);
  return 14 * ((line[0] * offset[0] + line[1] * offset[1] + line[2] * offset[2]) / (rig.bones.upperArm + rig.bones.forearm));
}

/** Without a wish the elbow hangs back when the hand is low, down and out in front of the body, and out to the side when the hand is high. */
function elbowPole(goal: HandGoal, sign: 1 | -1, rig: OpenRig, shoulder: V3, hand: V3, out: V3): V3 {
  if (goal.elbow) return set(out, sign * goal.elbow[0], goal.elbow[1], goal.elbow[2]);
  const up = (hand[1] - shoulder[1]) / (rig.bones.upperArm + rig.bones.forearm);
  const low = Math.min(1, Math.max(0, (-up - 0.1) / 0.7));
  const high = Math.min(1, Math.max(0, (up - 0.1) / 0.6));
  const middle = 1 - low - high;
  return set(out, sign * (0.5 * low + 0.75 * middle + high), -0.1 * low - 0.8 * middle - 0.35 * high, -low - 0.25 * middle + 0.1 * high);
}
