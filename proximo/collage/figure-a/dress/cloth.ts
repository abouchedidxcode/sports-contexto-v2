import type { Rig } from "../../contract";
import type { Flesh } from "../body/flesh";
import { Frame } from "../body/frame";
import type { Limb, Skeleton } from "../body/skeleton";
import type { Outfit } from "./outfit";

/** Where a trouser leg ends in this pose, and how it hangs there. */
export interface Hem {
  /** Middle of the opening and the middle of the leg at the same height, figure space. */
  readonly at: Float64Array;
  /** Where the cloth turns around the knee when it is longer than the thigh. */
  readonly knee: Float64Array;
  radius: number;
  /** Metres of cloth along the outside. */
  long: number;
  over: boolean;
}
export const hem = (): Hem => ({ at: new Float64Array(3), knee: new Float64Array(3), radius: 0, long: 0, over: false });

export const thighRadius = (skeleton: Skeleton): number => skeleton.build.unit * 0.112 * (1 + skeleton.build.heavy * 0.36);

/**
 * Cloth is not simulated, it is reasoned out: the hem is a hoop of fixed size around a leg, so it rests on whatever side of the leg is up and
 * hangs down on the other. On a straight leg it stands away evenly, on a raised thigh all the slack falls below it.
 */
export function hang(out: Hem, skeleton: Skeleton, limb: Limb, rig: Rig, outfit: Outfit): void {
  const { shorts } = outfit; const { bones } = rig;
  const leg = thighRadius(skeleton);
  const { hip, knee } = limb;
  const along = Math.min(shorts.hem, 0.97);
  const slim = leg * (1 - 0.3 * Math.min(1, shorts.hem));
  const radius = leg * shorts.wide;
  const slack = Math.max(0, radius - slim * 1.06);
  const a = hip.axes; const k = knee.axes;
  const dx = -(a[3] as number); const dy = -(a[4] as number); const dz = -(a[5] as number);
  /* Gravity without its part along the bone. */
  let gx = dy * dx; let gy = dy * dy - 1; let gz = dy * dz;
  const over = shorts.hem > 1;
  out.over = over;
  out.radius = radius;
  out.long = bones.thigh * shorts.hem;
  for (let i = 0; i < 3; i++) out.knee[i] = hip.point(i, 0, -bones.thigh * 0.97, 0);
  if (over) {
    /* Past the knee the cloth follows the shin a little and gravity a lot. */
    const rest = bones.thigh * (shorts.hem - 0.97);
    let hx = -(k[3] as number) * 0.55; let hy = -(k[4] as number) * 0.55 - 0.45; let hz = -(k[5] as number) * 0.55;
    const size = Math.hypot(hx, hy, hz) || 1; hx /= size; hy /= size; hz /= size;
    out.at[0] = (out.knee[0] as number) + hx * rest; out.at[1] = (out.knee[1] as number) + hy * rest; out.at[2] = (out.knee[2] as number) + hz * rest;
    gx *= 0.8; gy *= 0.8; gz *= 0.8;
    out.knee[0] = (out.knee[0] as number) + gx * slack * 0.7; out.knee[1] = (out.knee[1] as number) + gy * slack * 0.7; out.knee[2] = (out.knee[2] as number) + gz * slack * 0.7;
  } else {
    for (let i = 0; i < 3; i++) out.at[i] = hip.point(i, 0, -bones.thigh * along, 0);
  }
  /* Cloth falls outward, away from the other leg, so the two legs do not melt into a skirt. */
  const side = 0.12 * slack * limb.side;
  out.at[0] = (out.at[0] as number) + gx * slack * 0.95 + side; out.at[1] = (out.at[1] as number) + gy * slack * 0.95; out.at[2] = (out.at[2] as number) + gz * slack * 0.95;
}

/** Height of the waistband above the hips, along the lower back. */
export const waistband = (rig: Rig): number => rig.bones.waist * 0.86;

/** Volumes for the shorts. First the shared seat, then the left leg, then the right one. Returns where each group starts. */
export function shortsFlesh(flesh: Flesh, skeleton: Skeleton, rig: Rig, hems: readonly [Hem, Hem], outfit: Outfit): readonly [number, number, number, number] {
  const { hips, waist, build, left, right } = skeleton; const { bones } = rig;
  const u = build.muscle; const half = bones.hips / 2; const leg = thighRadius(skeleton);
  const start = flesh.count;
  const top = waistband(rig);
  flesh.add(hips, 0, top + 0.02 * u, 0.002 * u, 0.084 * u, hips, 0, 0.02 * u, 0, 0.092 * u, 0.03 * u).flat(hips, 1, 0, 0, 1.3);
  flesh.add(hips, -half * 0.7, 0.01 * u, -0.004 * u, 0.088 * u, hips, half * 0.7, 0.01 * u, -0.004 * u, 0.088 * u, 0.05 * u);
  flesh.add(hips, -half * 0.56, 0.012 * u, -0.046 * u, 0.066 * u, hips, half * 0.56, 0.012 * u, -0.046 * u, 0.066 * u, 0.04 * u);
  if (build.soft > 0) flesh.add(hips, 0, top, 0.03 * u, 0.076 * build.soft, hips, 0, 0, 0.026 * u, 0.07 * build.soft, 0.05 * u).flat(hips, 1, 0, 0, 1.3);
  const seat = flesh.count;
  let middle = seat;
  for (const at of [0, 1] as const) {
    const limb = at === 0 ? left : right; const end = hems[at];
    if (at === 1) middle = flesh.count;
    const spot = PLACE.set(end.at[0] as number, end.at[1] as number, end.at[2] as number);
    const bendAt = KNEE.set(end.knee[0] as number, end.knee[1] as number, end.knee[2] as number);
    const slim = Math.min(1, outfit.shorts.hem);
    /* The leg inside, so a raised thigh or a bent knee pushes the cloth out. */
    flesh.add(limb.hip, 0.002 * u, 0, 0.004 * u, leg * 1.03, limb.hip, 0, -bones.thigh * Math.min(0.96, outfit.shorts.hem), 0.004 * u, leg * (1.03 - 0.26 * slim), 0.05 * u);
    if (end.over) {
      flesh.add(limb.hip, 0.006 * u, -0.02 * u, 0, leg * 1.12, bendAt, 0, 0, 0, end.radius * 0.92, 0.05 * u);
      flesh.add(bendAt, 0, 0, 0, end.radius * 0.92, spot, 0, 0, 0, end.radius, 0.05 * u);
    } else {
      flesh.add(limb.hip, 0.006 * u, -0.02 * u, 0, leg * 1.1, spot, 0, 0, 0, end.radius, 0.05 * u);
    }
  }
  return [start, seat, middle, flesh.count];
}

/** Volumes for the jersey: ribs, chest and blades with cloth stretched over them, and the barrel that hangs from the chest to the waist. */
export function jerseyFlesh(flesh: Flesh, skeleton: Skeleton, rig: Rig, outfit: Outfit): readonly [number, number] {
  const { hips, waist, chest, build, left, right } = skeleton; const { bones } = rig;
  const u = build.muscle; const wide = bones.shoulders / 2;
  const start = flesh.count;
  const { air, blouse } = outfit.jersey;
  const loose = (air + blouse) * 0.5 * u;
  flesh.add(chest, 0, 0.1 * bones.chest, -0.002 * u, 0.1 * u + air * 0.6, chest, 0, 0.6 * bones.chest, -0.006 * u, 0.098 * u + air * 0.6, 0.045 * u).flat(chest, 1, 0, 0, Math.min(1.7, (wide * 0.68) / (0.096 * u)));
  flesh.add(hips, 0, waistband(rig) - 0.03 * u, 0.002 * u, 0.086 * u + loose * 0.5, chest, 0, 0.12 * bones.chest, 0.004 * u, 0.1 * u + loose, 0.06 * u).flat(waist, 1, 0, 0, 1.3);
  if (build.soft > 0) flesh.add(hips, 0, 0.1 * u, 0.032 * u, 0.084 * build.soft, waist, 0, 0.4 * bones.spine, 0.032 * u, 0.088 * build.soft, 0.06 * u).flat(waist, 1, 0, 0, 1.3);
  for (const limb of [left, right]) {
    const s = limb.side;
    const jx = chest.local(0, limb.shoulder.at[0] as number, limb.shoulder.at[1] as number, limb.shoulder.at[2] as number);
    const jy = chest.local(1, limb.shoulder.at[0] as number, limb.shoulder.at[1] as number, limb.shoulder.at[2] as number);
    const up = Math.max(0, limb.raised - 0.5) * 2;
    flesh.add(chest, s * 0.036 * u, 0.5 * bones.chest, 0.058 * u, 0.044 * u, chest, s * wide * 0.52, 0.62 * bones.chest, 0.034 * u, 0.04 * u, 0.04 * u, 0.008 * u);
    flesh.add(chest, s * wide * 0.52, 0.2 * bones.chest, -0.02 * u, 0.05 * u, chest, s * wide * 0.56, 0.5 * bones.chest, -0.02 * u, 0.045 * u, 0.045 * u);
    flesh.add(chest, s * 0.05 * u, 0.6 * bones.chest, -0.064 * u, 0.045 * u, chest, s * wide * 0.5, 0.66 * bones.chest, -0.04 * u, 0.042 * u, 0.04 * u);
    /* The strap lies on the slope between neck and shoulder and rides up with a raised arm. */
    flesh.add(chest, s * 0.034 * u, 1.04 * bones.chest, -0.02 * u, 0.034 * u, chest, jx * 0.8, jy + (0.002 + 0.02 * up) * u, -0.004 * u, 0.03 * u, 0.036 * u);
  }
  return [start, flesh.count];
}

/** A frame without a turn, for points that are already in figure space. */
class Spot extends Frame {
  constructor() { super(); this.axes[0] = 1; this.axes[4] = 1; this.axes[8] = 1; }
}
const place = (frame: Frame): { set(x: number, y: number, z: number): Frame } => ({ set: (x: number, y: number, z: number): Frame => { frame.at[0] = x; frame.at[1] = y; frame.at[2] = z; return frame; } });
const PLACE = place(new Spot());
const KNEE = place(new Spot());
