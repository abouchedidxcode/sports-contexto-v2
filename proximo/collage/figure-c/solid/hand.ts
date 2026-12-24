import type { Bones, HandShape, Side } from "../../contract";
import type { ArmPose } from "./arm";
import type { Girth } from "./girth";
import type { Flesh, Spindle } from "./flesh";
import type { Patch } from "./patches";
import type { Rails } from "./rails";
import { cross, lerp, reach, scale, spin, square, sub, unit, type Frame, type V3 } from "./vector";

/** Bend of the three joints and the spread to the thumb side, in degrees, for index, middle, ring and little finger. */
type Curl = readonly [number, number, number, number];
/** Directions of the three thumb bones: to the thumb side, along the fingers, to the palm. */
type Thumb = readonly [V3, V3, V3];
interface Grip { fingers: readonly [Curl, Curl, Curl, Curl]; thumb: Thumb }

const GRIPS: Record<HandShape, Grip> = {
  relaxed: { fingers: [[16, 24, 12, 5], [24, 30, 14, 1], [31, 34, 16, -3], [36, 34, 16, -9]], thumb: [[0.6, 0.74, 0.3], [0.3, 0.9, 0.32], [0.12, 0.94, 0.32]] },
  open: { fingers: [[-6, 8, 5, 14], [-2, 7, 4, 3], [0, 9, 5, -9], [-4, 10, 6, -23]], thumb: [[0.84, 0.5, 0.2], [0.86, 0.5, 0.04], [0.9, 0.42, -0.08]] },
  fist: { fingers: [[76, 98, 58, 2], [80, 100, 60, 0], [82, 100, 60, -1], [84, 98, 58, -4]], thumb: [[0.42, 0.72, 0.52], [-0.22, 0.6, 0.77], [-0.86, 0.26, 0.42]] },
  hold: { fingers: [[12, 16, 12, 13], [12, 18, 12, 3], [12, 18, 12, -8], [10, 16, 12, -20]], thumb: [[0.82, 0.5, 0.26], [0.78, 0.56, 0.3], [0.6, 0.68, 0.42]] },
  palm: { fingers: [[14, 18, 13, 16], [14, 18, 12, 4], [14, 18, 12, -9], [12, 18, 13, -23]], thumb: [[0.84, 0.48, 0.26], [0.82, 0.5, 0.3], [0.64, 0.64, 0.42]] },
  point: { fingers: [[0, 5, 3, 2], [74, 96, 56, 0], [80, 98, 58, -1], [84, 96, 56, -4]], thumb: [[0.5, 0.74, 0.44], [0.0, 0.8, 0.6], [-0.5, 0.7, 0.5]] },
  grip: { fingers: [[46, 70, 42, 4], [48, 72, 42, 1], [50, 72, 42, -2], [52, 70, 40, -6]], thumb: [[0.6, 0.66, 0.45], [0.2, 0.78, 0.6], [-0.2, 0.75, 0.62]] },
  flat: { fingers: [[3, 7, 5, 8], [3, 6, 4, 2], [4, 7, 5, -5], [4, 9, 6, -13]], thumb: [[0.74, 0.64, 0.14], [0.62, 0.78, 0.04], [0.56, 0.82, -0.02]] },
};

/** To the thumb side, along the hand, in shares of the hand's length: where each finger starts. Then its length and thickness. */
const FINGERS = [
  { base: [0.152, 0.5], long: 0.43, thick: 0.05, name: "index" }, { base: [0.05, 0.53], long: 0.47, thick: 0.052, name: "middle" },
  { base: [-0.052, 0.51], long: 0.44, thick: 0.049, name: "ring" }, { base: [-0.148, 0.46], long: 0.355, thick: 0.043, name: "little" },
] as const;
const BONES = [0.45, 0.31, 0.24] as const;
const RAD = Math.PI / 180;

export interface Finger { patch: Patch; joints: [V3, V3, V3, V3]; radii: [number, number, number, number]; palm: V3; root: V3 }
export interface HandPose { side: Side; frame: Frame; long: number; fingers: Finger[]; palm: V3; thumbSide: V3; ahead: V3 }

export function handPose(arm: ArmPose, bones: Bones, shape: HandShape): HandPose {
  const { hand, side } = arm;
  const long = bones.hand;
  const palm = scale(hand.x, -1);
  const ahead = scale(hand.y, -1);
  const thumbSide = hand.z;
  const at = (toThumb: number, along: number, toPalm: number): V3 => reach(reach(reach(hand.at, thumbSide, toThumb * long), ahead, along * long), palm, toPalm * long);
  const grip = GRIPS[shape];
  const fingers: Finger[] = FINGERS.map((finger, index) => {
    const [first, second, third, spread] = grip.fingers[index] as Curl;
    /* The knuckles lie on a gentle arch. */
    const arch = -0.03 + Math.abs(finger.base[0] - 0.03) * 0.12;
    const root = at(finger.base[0] * 0.5, 0.06, 0);
    const joints: V3[] = [at(finger.base[0], finger.base[1], arch)];
    /* Bent fingers cannot spread. */
    const wide = spread * (1 - Math.min(1, Math.max(0, first / 90)) * 0.8);
    const fan = unit(reach(scale(ahead, Math.cos(wide * RAD)), thumbSide, Math.sin(wide * RAD)));
    const hinge = unit(cross(fan, palm));
    let bend = 0;
    [first, second, third].forEach((angle, bone) => {
      bend += angle;
      const way = spin(fan, hinge, bend * RAD);
      joints.push(reach(joints[bone] as V3, way, finger.long * long * (BONES[bone] as number)));
    });
    const thick = finger.thick * long;
    return { patch: `${finger.name}${side}` as Patch, joints: joints as Finger["joints"], radii: [thick * 1.04, thick * 0.98, thick * 0.9, thick * 0.78], palm, root };
  });
  const bone = grip.thumb.map((way) => unit(reach(reach(scale(thumbSide, way[0]), ahead, way[1]), palm, way[2])));
  const base = at(0.1, 0.12, 0.03);
  const one = reach(base, bone[0] as V3, 0.215 * long);
  const two = reach(one, bone[1] as V3, 0.175 * long);
  const tip = reach(two, bone[2] as V3, 0.135 * long);
  const nail = unit(cross(bone[1] as V3, cross(palm, bone[1] as V3)));
  fingers.unshift({ patch: `thumb${side}` as Patch, joints: [base, one, two, tip], radii: [0.062 * long, 0.058 * long, 0.055 * long, 0.045 * long], palm: nail, root: at(0.03, 0.02, 0) });
  return { side, frame: hand, long, fingers, palm, thumbSide, ahead };
}

/** The bones of one finger, bone ends a little thicker than the middles. */
function fingerSpindles(finger: Finger, line: number): Spindle[] {
  const { joints, radii } = finger;
  return [0, 1, 2].map((bone) => ({
    from: joints[bone] as V3, to: joints[bone + 1] as V3, start: radii[bone] as number, end: radii[bone + 1] as number,
    belly: -(radii[bone] as number) * (bone === 2 ? -0.06 : 0.1), peak: 0.5, line, bold: 0.5,
  }));
}

export function palmSpindles(hand: HandPose, girth: Girth): Spindle[] {
  const { long, frame, fingers, palm } = hand;
  const at = (toThumb: number, along: number, toPalm: number): V3 => reach(reach(reach(frame.at, hand.thumbSide, toThumb * long), hand.ahead, along * long), palm, toPalm * long);
  const thumb = fingers[0] as Finger;
  const list: Spindle[] = [
    { from: at(0, -0.16, 0), to: at(0, 0.06, 0), start: girth.wrist * 0.86, end: girth.wrist * 0.9, flat: palm, thin: 0.74 },
    /* The cushion of the thumb and the heel of the hand. */
    { from: at(0.05, 0.05, 0.045), to: thumb.joints[1], start: 0.045 * long, end: 0.05 * long, belly: 0.034 * long, peak: 0.42, line: 61, bold: 1 },
    { from: at(-0.1, 0.07, 0.04), to: at(-0.128, 0.4, 0.025), start: 0.044 * long, end: 0.04 * long, belly: 0.02 * long, peak: 0.4, line: 62, bold: 0.7 },
    { from: thumb.joints[0], to: thumb.joints[1], start: 0.05 * long, end: 0.052 * long },
  ];
  for (const finger of fingers.slice(1)) {
    const knuckle = finger.joints[0];
    list.push({ from: finger.root, to: knuckle, start: 0.056 * long, end: finger.radii[0] * 1.08, line: 63, bold: 0 });
  }
  return list;
}

export function fillHand(flesh: Flesh, hand: HandPose, girth: Girth, open: (patch: Patch) => void): void {
  open(`palm${hand.side}` as Patch);
  flesh.addAll(palmSpindles(hand, girth));
  for (const [index, finger] of hand.fingers.entries()) {
    open(finger.patch);
    flesh.addAll(fingerSpindles(finger, 70 + index));
    flesh.add({ from: finger.root, to: finger.joints[0], start: 0.05 * hand.long, end: finger.radii[0] * 1.06 });
    if (index === 0) flesh.add({ from: hand.frame.at, to: finger.joints[1], start: 0.05 * hand.long, end: 0.05 * hand.long, belly: 0.03 * hand.long, peak: 0.4 });
  }
}

export function layHand(rails: Rails, hand: HandPose, girth: Girth, palmRings: number, rings: (patch: Patch) => number): void {
  const { long, frame, side, palm, ahead } = hand;
  const across = cross(palm, ahead);
  for (let ring = 0; ring < palmRings; ring++) {
    const share = ring / (palmRings - 4);
    const capped = Math.max(0, ring - (palmRings - 4)) / 3;
    const angle = capped * Math.PI * 0.5;
    const cos = Math.max(0.03, Math.cos(angle));
    const place = reach(frame.at, ahead, long * (-0.08 + 0.56 * Math.min(1, share)));
    const wide = capped > 0 ? long * 0.2 : girth.wrist + (long * 0.21 - girth.wrist) * Math.min(1, share * 1.4);
    rails.ring(`palm${side}` as Patch, ring, place, scale(palm, -cos), scale(across, cos), wide * 0.7, long * 0.3, share, scale(ahead, Math.sin(angle)));
  }
  for (const finger of hand.fingers) layFinger(rails, finger, rings(finger.patch));
}

function layFinger(rails: Rails, finger: Finger, rings: number): void {
  const { joints, radii, palm } = finger;
  const caps = 4;
  for (let ring = 0; ring < rings; ring++) {
    const share = Math.min(1, ring / (rings - 1 - caps));
    const at = share * 3 * 0.999;
    const bone = Math.floor(at);
    const rest = at - bone;
    const from = joints[bone] as V3;
    const to = joints[bone + 1] as V3;
    const way = unit(sub(to, from));
    const before = bone > 0 ? unit(sub(from, joints[bone - 1] as V3)) : way;
    const after = bone < 2 ? unit(sub(joints[bone + 2] as V3, to)) : way;
    const along = unit(rest < 0.5 ? lerp(lerp(before, way, 0.5), way, rest * 2) : lerp(way, lerp(way, after, 0.5), rest * 2 - 1));
    const place = lerp(from, to, rest);
    const hinge = unit(cross(along, palm), [1, 0, 0]);
    const under = square(cross(hinge, along), along);
    const right = cross(scale(along, -1), under);
    const guess = radii[bone] as number;
    const capped = Math.max(0, ring - (rings - 1 - caps)) / caps;
    const angle = capped * Math.PI * 0.5;
    const cos = Math.max(0.03, Math.cos(angle));
    rails.ring(finger.patch, ring, place, scale(right, cos), scale(under, cos), guess, guess * 2.1, at / 3, capped > 0 ? scale(along, Math.sin(angle)) : undefined);
  }
}
