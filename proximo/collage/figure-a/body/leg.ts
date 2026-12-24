import type { Bones } from "../../contract";
import type { Flesh } from "./flesh";
import type { Build, Limb, Skeleton } from "./skeleton";

/** Hip to knee, with the seat. Local x points away from the other leg, y up the bone, z to the front. */
export function thighFlesh(flesh: Flesh, skeleton: Skeleton, limb: Limb): void {
  const { hips, build, rig } = skeleton;
  const { hip, cap } = limb;
  const u = build.muscle; const b = build.bone; const s = limb.side;
  const long = rig.bones.thigh;
  const half = rig.bones.hips / 2;
  const tight = 1 - limb.bentLeg;
  flesh.add(hip, 0, 0.02 * u, 0, 0.066 * u, hip, 0, -long, 0, 0.042 * b, 0.03 * u);
  /* Seat: large at the back, small on the side. */
  flesh.add(hips, s * (half * 0.5), 0.05 * u, -0.042 * u, 0.06 * u, hip, 0.012 * u, -0.18 * long, -0.034 * u, 0.05 * u, 0.035 * u, 0.024 * u, 0.5);
  flesh.add(hips, s * (half + 0.004 * u), 0.085 * u, 0.004 * u, 0.04 * u, hip, 0.026 * u, -0.1 * long, 0, 0.045 * u, 0.03 * u, 0.012 * u, 0.5);
  /* Front: straight muscle in the middle, a sweep outside, a teardrop inside just above the knee. */
  flesh.add(hip, 0.002 * u, 0.02 * u, 0.034 * u, 0.034 * u, cap, 0, 0.036 * b, 0.034 * b, 0.016 * b, 0.02 * u, 0.026 * u, 0.42).bow(hip, 0, 0, 0.012 * u);
  flesh.add(hip, 0.034 * u, -0.06 * long, 0.004 * u, 0.034 * u, hip, 0.026 * u, -0.94 * long, 0.022 * u, 0.014 * u, 0.018 * u, 0.026 * u, 0.55).bow(hip, 0.012 * u, 0, 0.008 * u);
  flesh.add(hip, -0.016 * u, -0.38 * long, 0.02 * u, 0.026 * u, hip, -0.024 * u, -0.96 * long, 0.02 * u, 0.016 * u, 0.018 * u, (0.011 + 0.005 * tight) * u, 0.62).bow(hip, -0.006 * u, 0, 0.006 * u);
  /* Inside and back. */
  flesh.add(hip, -half * 0.55, 0.0, 0.0, 0.052 * u, hip, -0.02 * u, -0.7 * long, -0.006 * u, 0.026 * u, 0.026 * u, 0.012 * u, 0.4);
  flesh.add(hip, 0.014 * u, -0.06 * long, -0.036 * u, 0.034 * u, limb.knee, 0.028 * u, -0.02 * long, -0.016 * u, 0.0105 * b, 0.018 * u, 0.024 * u, 0.45);
  flesh.add(hip, -0.014 * u, -0.06 * long, -0.036 * u, 0.034 * u, limb.knee, -0.026 * u, -0.02 * long, -0.014 * u, 0.0105 * b, 0.018 * u, 0.024 * u, 0.48);
}

export function shinFlesh(flesh: Flesh, bones: Bones, build: Build, limb: Limb): void {
  const { hip, knee, cap, ankle } = limb;
  const u = build.muscle; const b = build.bone;
  const thigh = bones.thigh; const long = bones.shin;
  /* Knee: two knobs, a flat cap that slides with the bend, and the cord below it. */
  flesh.add(hip, 0.017 * b, -thigh + 0.004 * b, -0.002 * b, 0.039 * b, hip, -0.017 * b, -thigh + 0.004 * b, -0.002 * b, 0.039 * b, 0.028 * b);
  flesh.add(cap, 0, 0.02 * b, 0.028 * b, 0.0235 * b, cap, 0, -0.012 * b, 0.029 * b, 0.019 * b, 0.009 * b).flat(cap, 0, 0, 1, 0.8);
  flesh.add(cap, 0, -0.022 * b, 0.027 * b, 0.0125 * b, knee, 0, -0.17 * long, 0.024 * b, 0.0125 * b, 0.013 * b);
  flesh.add(knee, 0.014 * b, -0.05 * long, 0, 0.034 * b, knee, -0.014 * b, -0.05 * long, 0, 0.034 * b, 0.026 * b);
  /* Shin bone, the muscle beside it, the strip outside. */
  flesh.add(knee, -0.005 * b, -0.1 * long, 0.012 * b, 0.024 * b, knee, -0.004 * b, -0.96 * long, 0.006 * b, 0.0185 * b, 0.016 * u);
  flesh.add(knee, 0.018 * u, -0.1 * long, 0.012 * u, 0.015 * u, knee, 0.002 * u, -0.84 * long, 0.014 * u, 0.009 * u, 0.012 * u, 0.014 * u, 0.34).bow(knee, 0.004 * u, 0, 0.004 * u);
  flesh.add(knee, 0.027 * u, -0.12 * long, -0.004 * u, 0.014 * u, knee, 0.018 * u, -0.9 * long, -0.01 * u, 0.01 * u, 0.014 * u, 0.01 * u, 0.4);
  /* Calf: a long diamond. The inner head hangs lower than the outer one, both end in a wedge above the long tendon. */
  const push = 0.003 * Math.max(0, 1 - limb.bentLeg * 2);
  flesh.add(hip, -0.017 * u, -thigh * 0.985, -0.018 * u, 0.023 * u, knee, -0.008 * u, -0.66 * long, -0.02 * u, 0.012 * u, 0.018 * u, (0.017 + push) * u, 0.5).bow(knee, -0.009 * u, 0, -0.01 * u);
  flesh.add(hip, 0.017 * u, -thigh * 0.985, -0.018 * u, 0.023 * u, knee, 0.01 * u, -0.58 * long, -0.02 * u, 0.012 * u, 0.014 * u, (0.015 + push) * u, 0.48).bow(knee, 0.009 * u, 0, -0.01 * u);
  flesh.add(knee, 0, -0.22 * long, -0.008 * u, 0.028 * u, knee, 0, -0.84 * long, -0.016 * u, 0.0145 * u, 0.018 * u, 0.012 * u, 0.4);
  flesh.add(knee, 0, -0.62 * long, -0.022 * u, 0.0115 * b, ankle, 0, -0.006 * b, -0.028 * b, 0.0125 * b, 0.014 * u);
  /* Ankle and its two knobs, the outer one lower. */
  flesh.add(knee, 0, -0.8 * long, -0.003 * b, 0.0235 * b, ankle, 0, 0, -0.002 * b, 0.0265 * b, 0.018 * b);
  flesh.add(ankle, -0.021 * b, 0.012 * b, 0.002 * b, 0.0125 * b, ankle, -0.02 * b, 0.0, 0.002 * b, 0.012 * b, 0.01 * b);
  flesh.add(ankle, 0.022 * b, 0.002 * b, -0.006 * b, 0.0125 * b, ankle, 0.021 * b, -0.01 * b, -0.006 * b, 0.012 * b, 0.01 * b);
}
