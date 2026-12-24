import type { Bones, Joint, Rig, Side } from "../../contract";
import { Frame } from "./frame";

const NAMES = ["hips", "waist", "chest", "neck", "head"] as const;
const LIMB = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle", "toe"] as const;
export type Limb = Record<(typeof LIMB)[number], Frame> & {
  side: 1 | -1;
  /** End of the forearm: along the bone, but turned with the hand. */
  cuff: Frame;
  /** Half bent elbow and knee, where the point of the elbow and the kneecap sit. */
  hinge: Frame; cap: Frame;
  /** 0 straight to 1 fully folded. */
  bentArm: number; bentLeg: number;
  /** 0 hanging to 1 straight up. */
  raised: number;
};

/** How thick everything is. Lengths come from the bones, thickness from body size and mass. */
export interface Build {
  /** 1 for a body two metres tall. */
  unit: number;
  /** Size of muscles, bones and soft tissue, all around 1. */
  muscle: number; bone: number; soft: number;
  /** -1 slight, 0 typical, 1 very heavy. */
  heavy: number;
}

export function buildOf(bones: Bones): Build {
  const heavy = (bones.mass - 0.5) * 2;
  const unit = 0.32 + bones.body * 0.4;
  return {
    unit, heavy,
    muscle: unit * 1.3 * (1 + heavy * 0.24),
    bone: unit * 1.3 * (1 + heavy * 0.12),
    soft: Math.max(0, heavy) * unit,
  };
}

/** The bones as places and turns, plus a few in-between places that flesh hangs on. */
export class Skeleton {
  readonly hips = new Frame(); readonly waist = new Frame(); readonly chest = new Frame(); readonly neck = new Frame(); readonly head = new Frame();
  readonly left = limb(1);
  readonly right = limb(-1);
  rig!: Rig;
  build!: Build;

  pose(rig: Rig): this {
    this.rig = rig;
    this.build = buildOf(rig.bones);
    for (const name of NAMES) this[name].set(rig.at[name], rig.turn[name]);
    this.bend(this.left, "L");
    this.bend(this.right, "R");
    return this;
  }

  private bend(limbs: Limb, side: Side): void {
    const { rig } = this;
    for (const name of LIMB) limbs[name].set(rig.at[`${name}${side}` as Joint], rig.turn[`${name}${side}` as Joint], limbs.side);
    limbs.bentArm = fold(limbs.shoulder, limbs.elbow);
    limbs.bentLeg = fold(limbs.hip, limbs.knee);
    limbs.hinge.between(limbs.shoulder, limbs.elbow, 0.5);
    limbs.cap.between(limbs.hip, limbs.knee, 0.36);
    const down = -(limbs.shoulder.axes[3] as number) * (this.chest.axes[3] as number) - (limbs.shoulder.axes[4] as number) * (this.chest.axes[4] as number) - (limbs.shoulder.axes[5] as number) * (this.chest.axes[5] as number);
    limbs.raised = (1 + down) / 2;
    turnCuff(limbs.cuff, limbs.elbow, limbs.wrist);
  }
}

function limb(side: 1 | -1): Limb {
  const frames = Object.fromEntries(LIMB.map((name) => [name, new Frame()])) as Record<(typeof LIMB)[number], Frame>;
  return { ...frames, side, cuff: new Frame(), hinge: new Frame(), cap: new Frame(), bentArm: 0, bentLeg: 0, raised: 0 };
}

/** Angle between two bones as a share of a half turn. */
function fold(upper: Frame, lower: Frame): number {
  const a = upper.axes; const b = lower.axes;
  const dot = (a[3] as number) * (b[3] as number) + (a[4] as number) * (b[4] as number) + (a[5] as number) * (b[5] as number);
  return Math.acos(Math.min(1, Math.max(-1, dot))) / Math.PI;
}

/** Takes the direction from the forearm and the twist from the hand. */
function turnCuff(cuff: Frame, forearm: Frame, wrist: Frame): void {
  const m = cuff.axes; const f = forearm.axes; const w = wrist.axes;
  cuff.at.set(wrist.at); cuff.lateral = wrist.lateral;
  for (let i = 3; i < 6; i++) m[i] = f[i] as number;
  const along = (from: number): number => (w[from] as number) * (m[3] as number) + (w[from + 1] as number) * (m[4] as number) + (w[from + 2] as number) * (m[5] as number);
  const alongX = along(0);
  let x = 0; let y = 0; let z = 0;
  x = (w[0] as number) - alongX * (m[3] as number); y = (w[1] as number) - alongX * (m[4] as number); z = (w[2] as number) - alongX * (m[5] as number);
  let size = Math.hypot(x, y, z);
  const s = cuff.lateral;
  if (size < 0.35) {
    const alongZ = along(6);
    const zx = (w[6] as number) - alongZ * (m[3] as number); const zy = (w[7] as number) - alongZ * (m[4] as number); const zz = (w[8] as number) - alongZ * (m[5] as number);
    x = ((m[4] as number) * zz - (m[5] as number) * zy) * s; y = ((m[5] as number) * zx - (m[3] as number) * zz) * s; z = ((m[3] as number) * zy - (m[4] as number) * zx) * s;
    size = Math.hypot(x, y, z) || 1;
  }
  m[0] = x / size; m[1] = y / size; m[2] = z / size;
  m[6] = ((m[1] as number) * (m[5] as number) - (m[2] as number) * (m[4] as number)) * s;
  m[7] = ((m[2] as number) * (m[3] as number) - (m[0] as number) * (m[5] as number)) * s;
  m[8] = ((m[0] as number) * (m[4] as number) - (m[1] as number) * (m[3] as number)) * s;
}
