import type { Bones, Rig, Side, Vec3 } from "../../contract";
import type { Girth } from "./girth";
import type { Flesh, Spindle } from "./flesh";
import { dot, frame, lerp, point, reach, scale, size, smooth, steer, sub, unit, type Frame, type V3 } from "./vector";

/** One arm as the anatomist sees it. `out` is away from the body, `front` the side the forearm folds to. */
export interface ArmPose {
  side: Side;
  sign: 1 | -1;
  chest: Frame;
  upper: Frame;
  lower: Frame;
  hand: Frame;
  /** Shoulder to elbow, metres. */
  long: number;
  /** 0 straight, 1 folded. */
  fold: number;
  /** 0 hanging, 1 straight up. */
  lift: number;
}

const measured = (arm: Omit<ArmPose, "long" | "fold" | "lift">): ArmPose => ({
  ...arm, long: size(sub(arm.lower.at, arm.upper.at)),
  fold: smooth(0.1, 2.4, Math.acos(Math.min(1, Math.max(-1, dot(arm.upper.y, arm.lower.y))))), lift: 0.5 - 0.5 * dot(arm.upper.y, arm.chest.y),
});

export function armPose(rig: Rig, side: Side): ArmPose {
  const sign = side === "L" ? 1 : -1;
  const chest = frame(rig.at.chest, rig.turn.chest, sign);
  const upper = frame(rig.at[`shoulder${side}`], rig.turn[`shoulder${side}`], sign);
  const lower = frame(rig.at[`elbow${side}`], rig.turn[`elbow${side}`], sign);
  const hand = frame(rig.at[`wrist${side}`], rig.turn[`wrist${side}`], sign);
  return measured({ side, sign, chest, upper, lower, hand });
}

/** The same arm with elbow and wrist somewhere else. The bones turn with them, the hand keeps its direction. */
export function moveArm(arm: ArmPose, elbow: Vec3, wrist: Vec3): ArmPose {
  const { side, sign, chest, upper, lower, hand } = arm;
  return measured({
    side, sign, chest, upper: steer(upper, sub(lower.at, upper.at), sub(elbow, upper.at), upper.at), lower: steer(lower, sub(hand.at, lower.at), sub(wrist, elbow), elbow),
    hand: { ...hand, at: [wrist[0], wrist[1], wrist[2]] },
  });
}

/** The muscles that belong to the trunk and the arm at once. Both sheets are wrapped around them, so shoulder and arm are one skin. */
export function shoulderSpindles(arm: ArmPose, girth: Girth): Spindle[] {
  const { chest, upper, lift, long } = arm;
  const wide = girth.upperArm;
  const cap = girth.shoulder;
  const tight = 1 + lift * 0.28;
  const top = (x: number, y: number, z: number): V3 => reach(reach(reach(upper.at, chest.x, x * cap), chest.y, y * cap), chest.z, z * cap);
  const bone = (x: number, share: number, z: number): V3 => point(upper, x * wide, -share * long, z * wide);
  return [
    { from: top(0, 0.05, 0), to: bone(0, 0.42, 0), start: cap * 0.56, end: wide * 0.6 },
    { from: top(0.12, 0.3, 0.02), to: bone(0.5, 0.52, 0.02), start: cap * 0.34, end: wide * 0.12, belly: cap * 0.36 * tight, peak: 0.36, line: 1, bold: 1 },
    { from: top(-0.3, 0.24, 0.42), to: bone(0.44, 0.47, 0.22), start: cap * 0.26, end: wide * 0.1, belly: cap * 0.32 * tight, peak: 0.4, line: 2, bold: 0.75 },
    { from: top(-0.24, 0.2, -0.42), to: bone(0.4, 0.46, -0.2), start: cap * 0.26, end: wide * 0.1, belly: cap * 0.32 * tight, peak: 0.4, line: 3, bold: 0.6 },
  ];
}

/** From the elbow side: biceps, triceps, brachialis, the forearm in its two masses, elbow and wrist bones. */
export function armSpindles(arm: ArmPose, bones: Bones, girth: Girth): Spindle[] {
  const { upper, lower, hand, fold, long } = arm;
  const wide = girth.upperArm;
  const fore = girth.forearm;
  const wrist = girth.wrist;
  const reachOf = bones.forearm;
  const bone = (x: number, share: number, z: number): V3 => point(upper, x * wide, -share * long, z * wide);
  /* The hand's own directions: back of the hand is out, thumb is front. */
  const low = (share: number, back: number, thumb: number): V3 => reach(reach(lerp(lower.at, hand.at, share), hand.x, back), hand.z, thumb);
  const bunch = 1 + fold * 0.42;
  /* The point of the elbow looks away from the bend; on a straight arm it is simply behind. */
  const elbowBack = unit(lerp(unit(lerp(scale(upper.z, -1), scale(lower.z, -1), 0.5)), unit(sub(lower.y, upper.y), scale(upper.z, -1)), smooth(0.05, 0.4, fold)));
  return [
    { from: upper.at, to: lower.at, start: wide * 0.6, end: wide * 0.5 },
    { from: bone(0.02, 0.1 + fold * 0.1, 0.3), to: bone(0.02, 0.92 - fold * 0.08, 0.26), start: wide * 0.16, end: wide * 0.13, belly: wide * 0.5 * bunch, peak: 0.56 - fold * 0.04, line: 4, bold: 0.9 },
    { from: bone(-0.06, 0.1, -0.3), to: bone(0, 0.92, -0.2), start: wide * 0.18, end: wide * 0.18, belly: wide * 0.5, peak: 0.42, line: 5, bold: 0.8 },
    { from: bone(0.32, 0.16, -0.16), to: bone(0.12, 0.84, -0.24), start: wide * 0.12, end: wide * 0.1, belly: wide * 0.38 * (1.12 - fold * 0.2), peak: 0.42, line: 6, bold: 0.8 },
    { from: bone(0.3, 0.5, 0.08), to: bone(0.14, 1.03, 0.14), start: wide * 0.12, end: wide * 0.14, belly: wide * 0.28, peak: 0.5, line: 7, bold: 0.5 },
    /* Forearm. */
    { from: lower.at, to: low(0.62, 0, 0), start: fore * 0.62, end: fore * 0.52 },
    { from: low(0.5, 0, 0), to: hand.at, start: fore * 0.58, end: wrist * 0.92, flat: hand.x, thin: 0.72 },
    { from: bone(0.4, 0.93, 0.12), to: low(0.74, wrist * 0.1, wrist * 0.55), start: fore * 0.16, end: fore * 0.12, belly: fore * 0.52 * (1 + fold * 0.14), peak: 0.36, line: 8, bold: 1 },
    { from: bone(0.42, 1.0, -0.16), to: low(0.8, wrist * 0.45, 0), start: fore * 0.16, end: fore * 0.12, belly: fore * 0.42, peak: 0.34, line: 9, bold: 0.8 },
    { from: bone(-0.42, 1.0, 0.04), to: low(0.78, -wrist * 0.4, wrist * 0.1), start: fore * 0.2, end: fore * 0.12, belly: fore * 0.52, peak: 0.32, line: 10, bold: 0.8 },
    { from: bone(-0.3, 1.0, -0.2), to: low(0.86, -wrist * 0.15, -wrist * 0.5), start: fore * 0.2, end: fore * 0.14, belly: fore * 0.36, peak: 0.36, line: 11, bold: 0.6 },
    /* The point of the elbow and the bump above the little finger. */
    { from: reach(lower.at, elbowBack, wide * (0.2 + fold * 0.2)), to: reach(reach(lower.at, elbowBack, wide * (0.24 + fold * 0.26)), lower.y, -reachOf * 0.1), start: wide * 0.36, end: wide * 0.3, line: 12, bold: 0.7 },
    { from: low(0.93, wrist * 0.42, -wrist * 0.5), to: low(0.98, wrist * 0.42, -wrist * 0.52), start: wrist * 0.34, end: wrist * 0.34, line: 13, bold: 0.6 },
  ];
}

export function fillArm(flesh: Flesh, arm: ArmPose, bones: Bones, girth: Girth): void {
  flesh.addAll(shoulderSpindles(arm, girth));
  flesh.addAll(armSpindles(arm, bones, girth));
}
