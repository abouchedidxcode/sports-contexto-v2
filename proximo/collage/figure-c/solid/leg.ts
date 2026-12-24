import type { Bones, Rig, Side } from "../../contract";
import type { Girth } from "./girth";
import type { Spindle } from "./flesh";
import { dot, frame, lerp, point, reach, smooth, square, unit, type Frame, type V3 } from "./vector";

export interface LegPose {
  side: Side;
  sign: 1 | -1;
  upper: Frame;
  lower: Frame;
  foot: Frame;
  /** 0 straight, 1 folded. */
  fold: number;
  /** Which way the kneecap looks. */
  cap: V3;
}

export function legPose(rig: Rig, side: Side): LegPose {
  const sign = side === "L" ? 1 : -1;
  const upper = frame(rig.at[`hip${side}`], rig.turn[`hip${side}`], sign);
  const lower = frame(rig.at[`knee${side}`], rig.turn[`knee${side}`], sign);
  const foot = frame(rig.at[`ankle${side}`], rig.turn[`ankle${side}`], sign);
  const fold = smooth(0.1, 2.3, Math.acos(Math.min(1, Math.max(-1, dot(upper.y, lower.y)))));
  const middle = unit(lerp(upper.y, lower.y, 0.5));
  return { side, sign, upper, lower, foot, fold, cap: square(lerp(upper.z, lower.z, 0.5), middle) };
}

export function legSpindles(leg: LegPose, bones: Bones, girth: Girth): Spindle[] {
  const { upper, lower, cap, fold } = leg;
  const thigh = girth.thigh;
  const knee = girth.knee;
  const calf = girth.calf;
  const ankle = girth.ankle;
  const high = (x: number, share: number, z: number, unitOf = thigh): V3 => point(upper, x * unitOf, -share * bones.thigh, z * unitOf);
  const low = (x: number, share: number, z: number, unitOf = calf): V3 => point(lower, x * unitOf, -share * bones.shin, z * unitOf);
  const middle = unit(lerp(upper.y, lower.y, 0.5));
  const plate = reach(lower.at, cap, knee * (0.5 + fold * 0.12));
  const bunch = 1 + fold * 0.2;
  return [
    { from: upper.at, to: lower.at, start: thigh * 0.62, end: knee * 0.62 },
    { from: high(0.04, 0.02, 0.3), to: high(0.02, 0.92, 0.34, knee), start: thigh * 0.2, end: knee * 0.16, belly: thigh * 0.4, peak: 0.45, line: 21, bold: 0.7 },
    { from: high(0.4, 0.06, 0), to: high(0.42, 0.94, 0.16, knee), start: thigh * 0.2, end: knee * 0.18, belly: thigh * 0.38, peak: 0.5, line: 22, bold: 0.9 },
    { from: high(-0.22, 0.34, 0.16), to: high(-0.44, 0.98, 0.2, knee), start: thigh * 0.14, end: knee * 0.24, belly: thigh * 0.36, peak: 0.76, line: 23, bold: 0.9 },
    { from: high(-0.36, 0, -0.06), to: high(-0.26, 0.78, -0.1, knee), start: thigh * 0.36, end: knee * 0.16, belly: thigh * 0.24, peak: 0.3, line: 24, bold: 0.5 },
    { from: high(0.2, 0.05, -0.36), to: high(0.46, 1.04, -0.36, knee), start: thigh * 0.24, end: knee * 0.16, belly: thigh * 0.36 * bunch, peak: 0.5, line: 25, bold: 0.8 },
    { from: high(-0.2, 0.05, -0.36), to: high(-0.46, 1.04, -0.32, knee), start: thigh * 0.24, end: knee * 0.16, belly: thigh * 0.36 * bunch, peak: 0.5, line: 26, bold: 0.8 },
    /* Kneecap, its tendon, and the shin. */
    { from: reach(plate, middle, knee * 0.16), to: reach(plate, middle, -knee * 0.2), start: knee * 0.42, end: knee * 0.36, flat: cap, thin: 0.78, line: 27, bold: 1 },
    { from: reach(plate, middle, -knee * 0.3), to: low(0, 0.17, 0.44), start: knee * 0.2, end: calf * 0.16, line: 28, bold: 0.7 },
    { from: lower.at, to: leg.foot.at, start: knee * 0.66, end: ankle * 0.66 },
    { from: low(-0.26, 0.0, -0.26), to: low(-0.14, 0.64, -0.3), start: calf * 0.22, end: calf * 0.12, belly: calf * 0.5 * bunch, peak: 0.46, line: 29, bold: 1 },
    { from: low(0.28, 0.0, -0.24), to: low(0.16, 0.55, -0.3), start: calf * 0.22, end: calf * 0.12, belly: calf * 0.46 * bunch, peak: 0.44, line: 30, bold: 1 },
    { from: low(0.02, 0.3, -0.16), to: low(0, 0.9, -0.24, ankle), start: calf * 0.3, end: ankle * 0.24, belly: calf * 0.32, peak: 0.4, line: 31, bold: 0.7 },
    { from: low(0.24, 0.06, 0.2), to: low(-0.04, 0.86, 0.4, ankle), start: calf * 0.2, end: ankle * 0.16, belly: calf * 0.28, peak: 0.32, line: 32, bold: 0.7 },
    { from: low(-0.1, 0.12, 0.36), to: low(-0.1, 0.92, 0.4, ankle), start: calf * 0.12, end: ankle * 0.16, line: 33, bold: 0.6 },
    { from: low(0, 0.6, -0.44), to: low(0, 1.04, -0.62, ankle), start: calf * 0.14, end: ankle * 0.22, line: 34, bold: 0.8 },
    { from: low(-0.58, 0.96, 0.04, ankle), to: low(-0.58, 0.98, 0.04, ankle), start: ankle * 0.36, end: ankle * 0.36, line: 35, bold: 0.8 },
    { from: low(0.58, 0.99, -0.1, ankle), to: low(0.58, 1.01, -0.1, ankle), start: ankle * 0.34, end: ankle * 0.34, line: 36, bold: 0.8 },
  ];
}
