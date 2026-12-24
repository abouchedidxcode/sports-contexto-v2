import type { Rig } from "../../contract";
import type { Frame } from "../body/frame";
import type { Limb, Skeleton } from "../body/skeleton";
import { waistband } from "./cloth";
import type { Outfit } from "./outfit";

export const FOLD_LIMIT = 28;
const STRIDE = 12;
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/**
 * The creases an illustrator would draw: each one starts where the cloth is pinched and runs out along the pull. They bend the light and carry a
 * tapering stroke of ink. Which ones exist, and how deep they are, follows from the pose.
 */
export class Folds {
  readonly data = new Float32Array(FOLD_LIMIT * STRIDE);
  count = 0;
  /** The first ones belong to the jersey, the rest to the shorts. */
  jerseyEnd = 0;

  private add(from: Frame, ax: number, ay: number, az: number, to: Frame, bx: number, by: number, bz: number, wide: number, deep: number, ink: number, bow: Frame, cx: number, cy: number, cz: number): void {
    if (this.count >= FOLD_LIMIT || deep <= 0) return;
    const at = this.count++ * STRIDE; const d = this.data;
    for (let axis = 0; axis < 3; axis++) {
      d[at + axis] = from.point(axis, ax, ay, az);
      d[at + 4 + axis] = to.point(axis, bx, by, bz);
      d[at + 8 + axis] = bow.way(axis, cx, cy, cz);
    }
    d[at + 3] = wide; d[at + 7] = deep; d[at + 11] = ink;
  }

  pose(skeleton: Skeleton, rig: Rig, outfit: Outfit, seed: (index: number) => number): void {
    this.count = 0;
    this.jersey(skeleton, rig, outfit, seed);
    this.jerseyEnd = this.count;
    this.shorts(skeleton, skeleton.left, rig, outfit, seed, 0);
    this.shorts(skeleton, skeleton.right, rig, outfit, seed, 10);
  }

  private jersey(skeleton: Skeleton, rig: Rig, outfit: Outfit, seed: (index: number) => number): void {
    const { chest, hips, build, left, right } = skeleton; const { bones } = rig;
    const u = build.muscle; const loose = 0.6 + (outfit.jersey.air + outfit.jersey.blouse) * 12;
    const top = waistband(rig);
    /* Leaning to a side squeezes that side and stretches the other. Turning the chest against the hips winds the cloth. */
    const lean = clamp((chest.axes[3] as number) * (hips.axes[0] as number) + (chest.axes[4] as number) * (hips.axes[1] as number) + (chest.axes[5] as number) * (hips.axes[2] as number), -0.6, 0.6);
    const wind = clamp((chest.axes[6] as number) * (hips.axes[0] as number) + (chest.axes[7] as number) * (hips.axes[1] as number) + (chest.axes[8] as number) * (hips.axes[2] as number), -0.6, 0.6);
    for (const limb of [left, right]) {
      const s = limb.side; const squeeze = clamp(lean * s * 2.4, 0, 1);
      const pull = clamp((limb.raised - 0.28) * 1.7, 0, 1);
      const j = seed(s > 0 ? 1 : 2);
      const soft = 0.6 + 0.4 * squeeze;
      this.add(hips, s * 0.112 * u, top + (0.012 + 0.012 * j) * u, 0.05 * u, chest, s * 0.02 * u, (-0.32 + 0.1 * j) * bones.spine, 0.105 * u, 0.011 * u, 0.0075 * u * loose * soft, 0.95, hips, 0, -0.012 * u, 0.018 * u);
      this.add(hips, s * 0.12 * u, top + (0.05 + 0.02 * j) * u, 0.03 * u, chest, s * 0.05 * u, (-0.02 + 0.1 * j) * bones.spine, 0.098 * u, 0.01 * u, 0.0055 * u * loose * soft, 0.6 + 0.4 * squeeze, hips, 0, -0.008 * u, 0.02 * u);
      if (squeeze > 0.15) this.add(hips, s * 0.125 * u, top + 0.09 * u, 0.02 * u, chest, s * 0.03 * u, 0.12 * bones.spine, 0.1 * u, 0.011 * u, 0.008 * u * squeeze, 0.9, hips, 0, 0.01 * u, 0.02 * u);
      this.add(chest, s * bones.shoulders * (0.335 + 0.02 * pull), 0.2 * bones.chest, 0.05 * u, chest, s * (0.05 - 0.07 * pull) * u, (-0.06 - 0.5 * pull) * bones.chest, 0.108 * u, 0.0105 * u, 0.0052 * u * (0.7 + pull * 0.8) * loose, 0.55 + 0.4 * pull, chest, 0, 0, 0.014 * u);
      if (pull > 0.1) this.add(chest, s * bones.shoulders * 0.32, 0.42 * bones.chest, 0.064 * u, chest, s * 0.02 * u, 0.08 * bones.chest, 0.112 * u, 0.0095 * u, 0.006 * u * pull, 0.6 * pull, chest, 0, 0, 0.012 * u);
      if (wind * s > 0.12) this.add(hips, s * 0.115 * u, top + 0.02 * u, 0.045 * u, chest, -s * 0.09 * u, 0.02 * bones.chest, 0.085 * u, 0.013 * u, 0.012 * u * wind * s, 0.8, chest, 0, 0, 0.034 * u);
    }
  }

  private shorts(skeleton: Skeleton, limb: Limb, rig: Rig, outfit: Outfit, seed: (index: number) => number, salt: number): void {
    const { hips, build } = skeleton; const { bones } = rig; const { hip } = limb;
    const u = build.muscle; const s = limb.side;
    const long = bones.thigh * Math.min(0.95, outfit.shorts.hem);
    /* How far the thigh is lifted to the front, and how far out to the side. */
    const a = hip.axes; const h = hips.axes;
    const front = -((a[3] as number) * (h[6] as number) + (a[4] as number) * (h[7] as number) + (a[5] as number) * (h[8] as number));
    const out = -((a[3] as number) * (h[0] as number) + (a[4] as number) * (h[1] as number) + (a[5] as number) * (h[2] as number)) * s;
    const spread = clamp(out * 1.6, 0, 1); const lift = clamp(front * 1.25, 0, 1);
    const loose = 0.55 + outfit.shorts.flow * 0.6;
    const pull = clamp(0.35 + spread + lift * 0.7, 0, 1.3) * loose;
    const j = (index: number): number => seed(salt + index);
    const cz = 0.078 * u;
    /* Spokes from the crotch. */
    this.add(hips, s * 0.008 * u, -0.052 * u, cz, hip, (0.055 + 0.01 * j(3)) * u, (-0.04 + 0.03 * j(4)) * long, 0.098 * u, 0.0125 * u, 0.011 * u * pull, 1, hips, 0, -0.004 * u, 0.02 * u);
    this.add(hips, s * 0.014 * u, -0.062 * u, cz * 0.96, hip, (0.04 + 0.015 * j(5)) * u, (-0.4 - 0.1 * j(6)) * long, 0.1 * u, 0.0125 * u, 0.0105 * u * pull, 0.95, hip, 0, 0.012 * u, 0.018 * u);
    this.add(hips, s * 0.02 * u, -0.078 * u, cz * 0.86, hip, (-0.006 + 0.02 * j(7)) * u, (-0.72 - 0.1 * j(8)) * long, 0.1 * u, 0.012 * u, 0.008 * u * pull, 0.75, hip, -0.012 * u, 0, 0.016 * u);
    /* The groin crease when the thigh comes up, and its echo above it. */
    if (lift > 0.12) {
      this.add(hip, 0.092 * u, 0.045 * u, 0.045 * u, hips, s * 0.02 * u, -0.012 * u, 0.09 * u, 0.0125 * u, 0.014 * u * lift * loose, 1, hips, 0, 0.004 * u, 0.026 * u);
      this.add(hip, 0.098 * u, 0.002 * u, 0.04 * u, hip, 0.004 * u, -0.16 * long, 0.105 * u, 0.011 * u, 0.01 * u * lift * loose, 0.7, hip, 0, 0.006 * u, 0.026 * u);
    }
    /* From the hip bone down the outside. */
    this.add(hip, 0.086 * u, 0.06 * u, 0.034 * u, hip, (0.07 + 0.012 * j(9)) * u, -0.55 * long, 0.066 * u, 0.011 * u, 0.006 * u * loose, 0.5, hip, 0.012 * u, 0, 0.012 * u);
  }
}
