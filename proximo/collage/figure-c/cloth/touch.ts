import type { Rig, Vec3 } from "../../contract";
import { moveArm, type ArmPose } from "../solid/arm";
import type { Posed } from "../solid/body";
import type { Spindle } from "../solid/flesh";
import { BALL_RADIUS } from "../solid/girth";
import { gripBall, touches, type BallPose } from "../solid/grip";
import { handPose, type Finger, type HandPose } from "../solid/hand";
import { Relief } from "../solid/relief";
import { lerp, mix, reach, type V3 } from "../solid/vector";
import { jerseySpindles } from "./jersey";
import { shortsSpindles, trouser } from "./shorts";
import type { Pattern } from "./tailor";

/**
 * Arms, hands and the ball lie on the body, never in it. A pose knows bones only, but flesh and cloth are thicker than bones, and a baggy shirt is thicker than
 * any. We look straight at the picture, so only the depth has to give way: the outline of the pose stays exactly as it was posed.
 */
const relief = new Relief();
/** Places on the upper arm and on the forearm that are looked at, 0 to 1 along the bone. */
const UPPER = [0.75, 1] as const;
const LOWER = [1, 0.8, 0.6, 0.4, 0.2] as const;
/** What rests on something sinks in a little: share of its thickness that stays above the cloth. */
const REST = 0.86;
/** Nothing is moved further than this towards the viewer, in metres. */
const MOST = 0.45;
/** Beside the body an arm is in front of it as soon as it is not clearly behind. */
const BESIDE = 0.05;

interface Limb { arm: ArmPose; elbow: V3; wrist: V3; hand: HandPose; held: boolean }

const palmOf = (limb: Limb): V3 => { const { hand, wrist } = limb; return reach(wrist, hand.ahead, hand.long * 0.5); };
const raise = (at: V3, by: number): void => { at[2] += Math.min(MOST, by); };
const heavier = (body: Posed, share: number): number => mix(body.girth.forearm, body.girth.wrist, share * share);

/** How far a place has to come forward to lie on the body. 0 where there is nothing, null where it belongs behind it. */
function lack(at: Vec3, thick: number): number | null {
  if (!relief.hit(at[0], at[1])) return 0;
  if (at[2] < relief.middle - BESIDE) return null;
  return Math.max(0, relief.top(at[0], at[1]) + thick - at[2]);
}

/** Is the arm in front of the body? The place nearest to the hand that crosses the body decides for all of it. */
function inFront(limb: Limb): boolean {
  const { arm, elbow, wrist } = limb;
  for (const at of [palmOf(limb), ...LOWER.map((share) => lerp(elbow, wrist, share)), ...UPPER.map((share) => lerp(arm.upper.at, elbow, share)).reverse()]) {
    if (relief.hit(at[0], at[1])) return at[2] >= relief.middle - BESIDE;
  }
  return false;
}

/** Brings elbow and wrist forward until the whole arm lies on the body. A hand that holds the ball stays where it is, the elbow does it alone. */
function lift(limb: Limb, body: Posed): void {
  const { arm, elbow, wrist, held } = limb;
  const { girth } = body;
  if (!held) raise(wrist, lack(palmOf(limb), girth.palm) ?? 0);
  for (const share of LOWER) {
    if (held && share > 0.7) continue;
    const need = lack(lerp(elbow, wrist, share), heavier(body, share) * REST) ?? 0;
    if (need <= 0) continue;
    if (held) { raise(elbow, need / (1 - share)); continue; }
    const weight = need / ((1 - share) ** 2 + share ** 2);
    raise(elbow, weight * (1 - share));
    raise(wrist, weight * share);
  }
  for (const share of UPPER) raise(elbow, (lack(lerp(arm.upper.at, elbow, share), girth.upperArm * REST) ?? 0) / share);
}

/** Bones of an arm as plain rods, to lay the other arm on. */
const rods = ({ arm, elbow, wrist, hand }: Limb, body: Posed): Spindle[] => [
  { from: arm.upper.at, to: elbow, start: body.girth.upperArm, end: body.girth.upperArm * 0.86 }, { from: elbow, to: lerp(elbow, wrist, 0.4), start: body.girth.forearm, end: body.girth.forearm },
  { from: lerp(elbow, wrist, 0.4), to: wrist, start: body.girth.forearm, end: body.girth.wrist }, { from: wrist, to: reach(wrist, hand.ahead, hand.long * 0.55), start: body.girth.palm, end: body.girth.palm },
];

/** Every finger lies on what is under it, or stays out of sight behind it. Fingers of a hand decide together, the thumb for itself. */
function drape(hand: HandPose): void {
  const [thumb, ...fingers] = hand.fingers as [Finger, ...Finger[]];
  for (const group of [[thumb], fingers]) {
    let votes = 0;
    for (const { joints } of group) for (const at of joints) if (relief.hit(at[0], at[1])) votes += at[2] >= relief.middle - 0.02 ? 1 : -1;
    if (votes === 0) continue;
    for (const { joints, radii } of group) joints.forEach((at, index) => {
      if (!relief.hit(at[0], at[1])) return;
      const thick = (radii[index] as number) * 0.8;
      at[2] = votes > 0 ? Math.max(at[2], Math.min(at[2] + MOST, relief.top(at[0], at[1]) + thick)) : Math.min(at[2], relief.rear - thick);
    });
  }
}

/** How far the ball has to come forward so that it lies against shirt and shorts. */
function push(ball: Vec3): number {
  let most = 0;
  for (const [x, y] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const) {
    const [px, py] = [ball[0] + x * BALL_RADIUS, ball[1] + y * BALL_RADIUS];
    if (!relief.hit(px, py) || ball[2] < relief.middle) continue;
    most = Math.max(most, relief.top(px, py) + BALL_RADIUS * 0.94 * Math.sqrt(1 - x * x - y * y) - ball[2]);
  }
  return Math.min(MOST, most);
}

/** The photo of the head lies on top of the drawing. A ball in front of the face cannot be part of the drawing: it stays a paper ball of its own. */
function hidden(ball: Vec3, body: Posed): boolean {
  const { head } = body.trunk;
  const tall = body.bones.head;
  const middle = reach(head.at, head.y, tall * 0.42);
  return ball[2] > head.at[2] - 0.1 && Math.hypot((ball[0] - middle[0]) / (tall * 0.34 + BALL_RADIUS), (ball[1] - middle[1]) / (tall * 0.46 + BALL_RADIUS)) < 0.9;
}

/** The pose with arms, hands and ball where cloth and flesh leave room for them. */
export function layOn(body: Posed, rig: Rig, cut: Pattern): Posed {
  const { trunk, legs, bones, girth } = body;
  relief.begin(4.8 / girth.chestDeep);
  relief.add(jerseySpindles(trunk, body.arms, bones, girth, cut));
  const shoulders = relief.rows - 8;
  relief.add(shortsSpindles(trunk, [trouser(legs[0], bones, girth, cut), trouser(legs[1], bones, girth, cut)], bones, girth, cut));
  relief.add(legs.flatMap(({ upper, lower, foot }): Spindle[] => [
    { from: upper.at, to: lower.at, start: girth.thigh, end: girth.knee }, { from: lower.at, to: lerp(lower.at, foot.at, 0.35), start: girth.knee, end: girth.calf }, { from: lerp(lower.at, foot.at, 0.35), to: foot.at, start: girth.calf, end: girth.ankle },
  ]));
  const solid = relief.rows;
  const own = (index: number): void => { relief.skip = [shoulders + index * 4, 4]; };

  const { ball: carried } = rig;
  const ball: BallPose | null = carried?.held && !hidden(carried.at, body) ? { at: [...carried.at], turn: carried.turn } : null;
  const limbs = body.arms.map((arm, index): Limb => {
    const hand = body.hands[index as 0 | 1];
    const holds = ball !== null && (carried?.held === "both" || carried?.held === arm.side) && touches(hand, ball.at);
    return { arm, elbow: [...arm.lower.at], wrist: [...arm.hand.at], hand, held: holds };
  }) as [Limb, Limb];
  const fronts = limbs.map((limb, index) => { own(index); return inFront(limb); });
  if (ball) {
    /* Ball and both hands on it move as one. */
    relief.skip = [0, 0];
    let shift = push(ball.at);
    limbs.forEach((limb, index) => { own(index); if (limb.held && fronts[index]) shift = Math.max(shift, lack(palmOf(limb), girth.palm) ?? 0); });
    raise(ball.at, shift);
    for (const limb of limbs) if (limb.held) { raise(limb.wrist, shift); raise(limb.elbow, shift * 0.5); }
  }
  limbs.forEach((limb, index) => { own(index); if (fronts[index]) lift(limb, body); });
  /* Then the arm that is further in front is laid over the other one. */
  if (fronts[0] && fronts[1]) {
    const over = palmOf(limbs[0])[2] + limbs[0].elbow[2] > palmOf(limbs[1])[2] + limbs[1].elbow[2] ? 0 : 1;
    relief.skip = [0, solid];
    relief.add(rods(limbs[1 - over] as Limb, body));
    lift(limbs[over] as Limb, body);
    relief.shorten(solid);
  }
  const arms = limbs.map((limb) => moveArm(limb.arm, limb.elbow, limb.wrist)) as unknown as Posed["arms"];
  const hands = limbs.map((limb, index) => {
    const arm = arms[index as 0 | 1];
    const hand = handPose(arm, bones, index === 0 ? rig.handL : rig.handR);
    if (limb.held && ball) { gripBall(hand, ball.at); return hand; }
    own(index);
    relief.add(rods(limbs[1 - index] as Limb, body));
    drape(hand);
    relief.shorten(solid);
    return hand;
  }) as unknown as Posed["hands"];
  return { ...body, arms, hands, ball };
}
