import type { Vec3 } from "../../contract";
import { trouser } from "../cloth/shorts";
import type { Pattern } from "../cloth/tailor";
import type { Posed } from "../solid/body";
import { aboveOf, seenFrom } from "../shoe/view";
import { BALL_RADIUS, FOOT } from "../solid/girth";
import { collarOf } from "../solid/trunk";
import { lerp, point, reach } from "../solid/vector";
import type { Scissors } from "./scissors";

/** Round strokes that cover the whole drawing in the picture plane, a little generously. The scissors keep their distance from these. */
export function traceBody(scissors: Scissors, body: Posed, cut: Pattern, punch: number): void {
  const { trunk, arms, legs, hands, bones, girth } = body;
  const full = (at: Vec3, radius: number): number => radius * (1 + Math.min(0.6, Math.max(-0.25, at[2] * punch)));
  const stroke = (from: Vec3, to: Vec3, start: number, end: number): void => scissors.add(from, to, full(from, start), full(to, end));
  const { chest, waist, hips, head, neck } = trunk;
  const wide = girth.chestWide * (1 + cut.ease * 0.5);
  const belly = girth.waistWide * (1.02 + cut.blouse * 0.6);
  stroke(point(chest, -wide * 0.4, 0, 0), point(chest, wide * 0.4, 0, 0), wide * 0.62, wide * 0.62);
  /* The sides of the shirt under the arms, or the blades would bite into them when the arms go up. */
  for (const side of [-1, 1]) stroke(point(chest, side * wide * 0.62, bones.chest * 0.34, 0), point(chest, side * wide * 0.6, -bones.spine * 0.5, 0), wide * 0.44, wide * 0.42);
  stroke(chest.at, waist.at, wide * 0.92, belly);
  stroke(waist.at, hips.at, belly, girth.hipWide * 1.02);
  const collar = collarOf(bones);
  stroke(neck.at, reach(head.at, head.y, -collar * 0.3), collar, collar * 0.9);
  for (const arm of arms) {
    const shoulder = reach(arm.upper.at, arm.chest.y, girth.shoulder * 0.2);
    stroke(point(neck, 0, 0, 0), shoulder, collar * 0.7, girth.shoulder * 0.95);
    /* The armpit, stretched when the arm goes up. */
    stroke(arm.upper.at, lerp(arm.upper.at, point(chest, 0, -bones.spine * 0.3, 0), 0.62), girth.shoulder * 1.02, wide * 0.6);
    stroke(shoulder, lerp(arm.upper.at, arm.lower.at, 0.5), girth.shoulder * 1.05, girth.upperArm * 1.08);
    stroke(lerp(arm.upper.at, arm.lower.at, 0.5), arm.lower.at, girth.upperArm * 1.08, girth.upperArm * 0.9);
    stroke(arm.lower.at, lerp(arm.lower.at, arm.hand.at, 0.4), girth.forearm * 1.05, girth.forearm * 1.1);
    stroke(lerp(arm.lower.at, arm.hand.at, 0.4), arm.hand.at, girth.forearm * 1.1, girth.wrist * 1.1);
  }
  if (body.ball) scissors.add(body.ball.at, body.ball.at, BALL_RADIUS, BALL_RADIUS);
  for (const hand of hands) for (const finger of hand.fingers) {
    const [one, two, three, tip] = finger.joints;
    const [r0, r1, r2, r3] = finger.radii;
    stroke(hand.frame.at, one, girth.wrist, r0 * 1.3);
    stroke(one, two, r0 * 1.1, r1 * 1.1);
    stroke(two, three, r1 * 1.1, r2 * 1.1);
    stroke(three, tip, r2 * 1.1, r3 * 1.15);
  }
  for (const leg of legs) {
    const cloth = trouser(leg, bones, girth, cut);
    stroke(cloth.hip, cloth.hem, cloth.top, cloth.bottom * (1 + cut.wave));
    stroke(leg.upper.at, leg.lower.at, girth.thigh, girth.knee * 1.05);
    stroke(leg.lower.at, lerp(leg.lower.at, leg.foot.at, 0.35), girth.knee, girth.calf * 1.05);
    stroke(lerp(leg.lower.at, leg.foot.at, 0.35), leg.foot.at, girth.calf * 1.05, girth.ankle * 1.2);
    const { foot } = leg;
    const long = bones.foot * 1.18;
    const sole = -bones.ankle + long * 0.12;
    const above = aboveOf(foot, bones.ankle);
    const seen = (x: number, y: number, z: number): Vec3 => seenFrom(above, foot.at, point(foot, x, y, z));
    stroke(seen(0, sole, -long * (FOOT.heel - 0.1)), seen(0.01, sole, long * 0.4), long * 0.13, long * 0.15);
    stroke(seen(0.01, sole, long * 0.4), seen(0, sole, long * 0.58), long * 0.15, long * 0.14);
    stroke(foot.at, seen(0, -bones.ankle * 0.3, long * 0.2), long * 0.15, long * 0.13);
  }
}
