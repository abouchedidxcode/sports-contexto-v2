import { onBall, onCourt, type Hand } from "../goals";
import { RIM_RADIUS, type Vec3 } from "../../contract";

/** How two hands lie on a ball, and how hands hold on to iron. All for right-handers. */
export interface Hands { L: Hand; R: Hand }

/** Both hands on the sides, thumbs up: rebounds, chinning the ball, chest height. */
export const SIDES: Hands = { L: onBall(1, 0, -0.2, { fingers: [-0.1, 0.45, 1] }), R: onBall(1, 0, -0.2, { fingers: [-0.1, 0.45, 1] }) };
/** Ready to shoot: the right hand behind and under the ball, the left one on its side. */
export const THREAT: Hands = { L: onBall(0.85, 0.2, 0.35, { fingers: [-0.35, 0.6, 0.7] }), R: onBall(0.45, -0.5, -0.75, { fingers: [0.1, 0.75, 0.75] }) };
/** Ball low at the right hip, protected: the left hand on top and in front, the right one behind and under. */
export const POCKET: Hands = { L: onBall(0.45, 0.6, 0.6, { fingers: [-0.8, -0.1, 0.5] }), R: onBall(0.55, -0.45, -0.7, { fingers: [0, -0.1, 1] }) };
/** On the way up beside the head: the right hand under the ball, the left one steadies it from the front. */
export const RISING: Hands = { L: onBall(0.75, 0.05, 0.6, { fingers: [-0.4, 0.85, 0.2] }), R: onBall(0.35, -0.75, -0.5, { fingers: [0.1, 0.55, -0.55] }) };

/** High above the head, a hand on either side, elbows wide. The arms may go behind the photo. */
export const ABOVE: Hands = { L: onBall(1, 0, -0.1, { still: true, behind: true, fingers: [-0.1, 0.85, -0.4], elbow: [1, -0.1, 0.35] }), R: onBall(1, 0, -0.1, { still: true, behind: true, fingers: [-0.1, 0.85, -0.4], elbow: [1, -0.1, 0.35] }) };

/** Fingers over the front edge of the rim, `aside` metres from its middle (plus is the picture's right). */
export function onRim(rim: Vec3, aside: number, out = 0): Hand {
  const deep = Math.sqrt(Math.max(0, RIM_RADIUS ** 2 - aside ** 2));
  return onCourt([rim[0] + aside, rim[1], rim[2] + deep], { fingers: [out, 1, -0.12], palm: [0, 0.1, -1], elbow: [1, -0.2, 0.3], shape: "grip" });
}
/** The hand on top of a ball that goes down through the ring. */
export const overRim = (rim: Vec3, aside: number, high = 0.27): Hand =>
  onCourt([rim[0] + aside, rim[1] + high, rim[2] + 0.24], { fingers: [0.55, -0.75, -0.25], palm: [0.1, -1, -0.15], elbow: [0.55, 1, 0.3], shape: "palm" });
