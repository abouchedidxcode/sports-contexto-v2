import type { Flesh } from "./flesh";
import type { Skeleton } from "./skeleton";

/** Hips, belly, ribs and neck. Everything here is shared by both sides. */
export function trunkFlesh(flesh: Flesh, skeleton: Skeleton): void {
  const { hips, waist, chest, neck, head, build, rig } = skeleton;
  const { bones } = rig;
  const u = build.muscle; const soft = build.soft;
  const wide = bones.shoulders / 2;
  const half = bones.hips / 2;
  flesh.add(hips, -half * 0.62, 0.012 * u, 0, 0.078 * u, hips, half * 0.62, 0.012 * u, 0, 0.078 * u, 0.04 * u).flat(hips, 0, 0, 1, 0.94);
  flesh.add(hips, 0, 0.02 * u, 0.0, 0.088 * u, waist, 0, 0.02 * u, 0.0, 0.082 * u, 0.05 * u).flat(waist, 1, 0, 0, 1.24);
  flesh.add(waist, 0, 0, 0, 0.082 * u, chest, 0, 0.1 * bones.chest, 0, 0.09 * u, 0.05 * u).flat(waist, 1, 0, 0, 1.26);
  if (soft > 0) flesh.add(hips, 0, 0.06 * u, 0.03 * u, 0.08 * soft, waist, 0, 0.4 * bones.spine, 0.03 * u, 0.082 * soft, 0.06 * u, 0.02 * soft, 0.5).flat(waist, 1, 0, 0, 1.3);
  /* Rib cage: wider than deep, widest under the armpits. */
  flesh.add(chest, 0, 0.06 * bones.chest, -0.002 * u, 0.094 * u, chest, 0, 0.62 * bones.chest, -0.008 * u, 0.094 * u, 0.045 * u).flat(chest, 1, 0, 0, Math.min(1.7, (wide * 0.66) / (0.094 * u)));
  flesh.add(chest, -wide * 0.42, 0.74 * bones.chest, -0.012 * u, 0.062 * u, chest, wide * 0.42, 0.74 * bones.chest, -0.012 * u, 0.062 * u, 0.045 * u);
  /* Neck: a column that leans forward a little, two cords from behind the ears to the pit of the throat, and the larynx. */
  /* The photo heads are large, so the neck is strong. */
  const n = u + 0.35 * bones.head;
  flesh.add(chest, 0, 0.84 * bones.chest, -0.016 * u, 0.074 * n, neck, 0, 0.1 * bones.neck, -0.008 * u, 0.066 * n, 0.045 * u);
  flesh.add(neck, 0, -0.1 * bones.neck, -0.008 * u, 0.067 * n, head, 0, 0.3 * bones.neck, 0.002 * u, 0.07 * n, 0.024 * u);
  for (const s of [1, -1]) flesh.add(chest, s * 0.012 * u, 0.98 * bones.chest, 0.05 * u, 0.0115 * u, head, s * 0.06 * n, 0.3 * bones.neck, -0.004 * u, 0.018 * u, 0.014 * u, 0.004 * u, 0.6).bow(neck, 0, 0, 0.014 * u);
  flesh.add(neck, 0, 0.3 * bones.neck, 0.06 * n, 0.0125 * u, neck, 0, 0.6 * bones.neck, 0.062 * n, 0.0125 * u, 0.014 * u);
}
