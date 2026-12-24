import type { Vec3 } from "../../contract";
import { BALL_RADIUS } from "./girth";
import type { Finger, HandPose } from "./hand";
import { dot, reach, size, square, sub, unit, type V3 } from "./vector";

/** The ball of a pose as it is printed: the middle and how it is turned. */
export interface BallPose { at: V3; turn: readonly [number, number, number, number] }

/** How far a finger sinks into leather and skin, as a share of its thickness. */
const PRESS = 0.88;
/** A joint does not bend further than this, as the cosine between the bone and the way to the middle of the ball. */
const BEND = 0.8;

/** Lays the bones of a finger on the ball, one after the other: each keeps its length and its direction along the leather and ends on it. */
function wrap(finger: Finger, ball: Vec3, from: number): void {
  const { joints, radii } = finger;
  const before = joints.map((joint): V3 => [...joint]);
  const first = joints[from] as V3;
  const out = sub(first, ball);
  const least = BALL_RADIUS + (radii[from] as number) * PRESS;
  if (size(out) < least) joints[from] = reach(ball, unit(out), least);
  for (let bone = from; bone < 3; bone++) {
    const at = joints[bone] as V3;
    const way = sub(before[bone + 1] as V3, before[bone] as V3);
    const long = size(way);
    const home = sub(ball, at);
    const far = size(home);
    const inward = unit(home);
    const end = BALL_RADIUS + (radii[bone + 1] as number) * PRESS;
    const bend = Math.min(BEND, Math.max(-0.4, (far * far + long * long - end * end) / (2 * far * long)));
    const along = square(way, inward);
    joints[bone + 1] = reach(reach(at, inward, long * bend), along, long * Math.sqrt(1 - bend * bend));
  }
}

/** Does this hand lie on the ball? */
export const touches = (hand: HandPose, ball: Vec3): boolean => {
  const palm = reach(hand.frame.at, hand.ahead, hand.long * 0.5);
  const away = size(sub(palm, ball));
  return away < BALL_RADIUS + hand.long * 0.36 && dot(sub(ball, palm), hand.palm) > 0;
};

/** Closes the fingers of a hand around the ball. */
export function gripBall(hand: HandPose, ball: Vec3): void {
  for (const [index, finger] of hand.fingers.entries()) wrap(finger, ball, index === 0 ? 1 : 0);
}
