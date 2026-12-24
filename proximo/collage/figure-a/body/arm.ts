import type { Bones } from "../../contract";
import type { Flesh } from "./flesh";
import type { Build, Limb, Skeleton } from "./skeleton";

/**
 * Shoulder to wrist. Local x points away from the body, y up the bone, z to the front (the side of the biceps, and of the thumb at rest).
 * Numbers are metres on a typical man two metres tall and are scaled by `u` (muscle) and `b` (bone).
 */
export function shoulderFlesh(flesh: Flesh, skeleton: Skeleton, limb: Limb): void {
  const { chest, build, rig } = skeleton;
  const { shoulder } = limb;
  const u = build.muscle; const b = build.bone;
  const upper = rig.bones.upperArm;
  const s = limb.side;
  /* Where the shoulder joint is on the chest. The blade and collarbone travel with it. */
  const jx = chest.local(0, shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number) * s;
  const jy = chest.local(1, shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number);
  const jz = chest.local(2, shoulder.at[0] as number, shoulder.at[1] as number, shoulder.at[2] as number);
  const up = Math.max(0, limb.raised - 0.5) * 2;
  const lift = 0.02 * up * u;
  const px = (x: number): number => (jx + x * u) * s;
  const py = (y: number): number => jy + y * u + lift;
  const pz = (z: number): number => jz + z * u;
  const bunch = 0.008 * up;

  /* Chest: three fans of the pectoral, from collarbone, breastbone and ribs to the arm. They stretch flat when the arm goes up. */
  const pec = 1 - 0.4 * up;
  flesh.add(chest, s * 0.03 * u, 0.3 * rig.bones.chest, 0.07 * u, 0.03 * u, shoulder, -0.006 * u, -0.22 * upper, 0.01 * u, 0.018 * u, 0.03 * u, 0.018 * u * pec, 0.35).flat(chest, s * 0.3, 0, 1, 0.75);
  flesh.add(chest, s * 0.026 * u, 0.55 * rig.bones.chest, 0.066 * u, 0.036 * u, shoulder, -0.002 * u, -0.19 * upper, 0.014 * u, 0.02 * u, 0.03 * u, 0.02 * u * pec, 0.4).flat(chest, s * 0.25, 0, 1, 0.75);
  flesh.add(chest, s * 0.045 * u, 0.8 * rig.bones.chest, 0.05 * u, 0.032 * u, shoulder, 0.004 * u, -0.15 * upper, 0.016 * u, 0.02 * u, 0.028 * u, 0.012 * u * pec, 0.45).flat(chest, s * 0.2, 0.3, 1, 0.75);
  /* Back: the wide muscle behind the armpit, the blade, and the slope from neck to shoulder. */
  flesh.add(chest, s * 0.075 * u, -0.1 * rig.bones.chest, -0.04 * u, 0.045 * u, shoulder, -0.014 * u, -0.15 * upper, -0.014 * u, 0.018 * u, 0.034 * u, 0.02 * u, 0.4).bow(chest, s * 0.012 * u, 0, -0.012 * u);
  flesh.add(chest, s * 0.05 * u, 0.6 * rig.bones.chest, -0.066 * u, 0.042 * u, chest, px(-0.03), py(-0.02), pz(-0.026), 0.036 * u, 0.034 * u, 0.008 * u, 0.5).flat(chest, 0, 0, 1, 0.75);
  flesh.add(chest, s * 0.024 * u, 1.2 * rig.bones.chest, -0.026 * u, 0.034 * u, chest, px(-0.028), py(0.006), pz(-0.01), 0.026 * u, 0.034 * u, 0.006 * u + 0.012 * up * u, 0.45);
  /* Collarbone, a clear ridge on slight players and almost gone on heavy ones. */
  const ridge = (0.0098 - 0.004 * Math.max(0, build.heavy)) * b;
  flesh.add(chest, s * 0.02 * u, 0.98 * rig.bones.chest, 0.05 * u, ridge * 1.2, chest, px(-0.016), py(0.024), pz(0.012), ridge, 0.013 * u).bow(chest, 0, 0, 0.014 * u);

  /* Shoulder cap: front, back and side heads that share one round top and meet a hand's width down the arm. */
  const cap = 0.014 + bunch;
  flesh.add(chest, px(-0.02), py(-0.008), pz(0.02), 0.031 * u, shoulder, 0.013 * u, -0.5 * upper, 0.008 * u, 0.012 * u, 0.03 * u, cap * u, 0.3).bow(shoulder, 0.006 * u, 0, 0.006 * u);
  flesh.add(chest, px(-0.02), py(-0.01), pz(-0.022), 0.031 * u, shoulder, 0.012 * u, -0.5 * upper, -0.008 * u, 0.012 * u, 0.03 * u, cap * u, 0.3).bow(shoulder, 0.006 * u, 0, -0.006 * u);
  flesh.add(chest, px(-0.002), py(-0.01), pz(0), 0.036 * u, shoulder, 0.017 * u, -0.54 * upper, 0.001 * u, 0.012 * u, 0.02 * u, (cap + 0.004) * u, 0.3).bow(shoulder, 0.012 * u, 0, 0);
}

export function armFlesh(flesh: Flesh, bones: Bones, build: Build, limb: Limb): void {
  const { shoulder, elbow, cuff, hinge } = limb;
  const u = build.muscle; const b = build.bone;
  const upper = bones.upperArm; const fore = bones.forearm;
  const bent = limb.bentArm;
  /* A folded arm shortens the biceps, which has to go somewhere. A straight one hardens the triceps. */
  const curl = Math.min(1, bent * 1.7);
  const push = 1 - curl;
  flesh.add(shoulder, 0, 0, 0, 0.036 * b, elbow, 0, 0, 0, 0.03 * b, 0.02 * u);
  /* Biceps, long and short head. */
  const lift = 0.02 + 0.01 * curl;
  flesh.add(shoulder, 0.007 * u, -0.14 * upper, 0.012 * u, 0.018 * u, shoulder, 0.004 * u, -0.9 * upper, 0.018 * u, 0.013 * u, 0.014 * u, (0.017 + 0.011 * curl) * u, 0.6 - 0.1 * curl).bow(shoulder, 0.002 * u, 0, lift * u);
  flesh.add(shoulder, -0.013 * u, -0.16 * upper, 0.01 * u, 0.018 * u, shoulder, -0.006 * u, -0.9 * upper, 0.016 * u, 0.012 * u, 0.01 * u, (0.017 + 0.01 * curl) * u, 0.56 - 0.1 * curl).bow(shoulder, -0.002 * u, 0, lift * u);
  flesh.add(shoulder, 0.017 * u, -0.5 * upper, 0.006 * u, 0.012 * u, elbow, 0.006 * u, -0.1 * fore, 0.008 * u, 0.012 * u, 0.012 * u, 0.012 * u, 0.42);
  /* Triceps: long head inside, lateral head outside, one flat tendon to the point of the elbow. */
  flesh.add(shoulder, -0.012 * u, -0.1 * upper, -0.014 * u, 0.022 * u, shoulder, -0.004 * u, -0.86 * upper, -0.018 * u, 0.012 * u, 0.014 * u, (0.021 + 0.004 * push) * u, 0.42).bow(shoulder, -0.004 * u, 0, -0.012 * u);
  flesh.add(shoulder, 0.014 * u, -0.2 * upper, -0.012 * u, 0.02 * u, shoulder, 0.004 * u, -0.82 * upper, -0.018 * u, 0.012 * u, 0.012 * u, (0.02 + 0.005 * push) * u, 0.4).bow(shoulder, 0.004 * u, 0, -0.01 * u);
  flesh.add(shoulder, 0, -0.6 * upper, -0.02 * u, 0.018 * u, hinge, 0, 0.004 * b, -0.024 * b, 0.013 * b, 0.014 * u);
  /* Point of the elbow and its two knobs. */
  flesh.add(hinge, 0, 0.012 * b, -0.02 * b, 0.0145 * b, elbow, -0.002 * b, -0.024 * b, -0.02 * b, 0.0125 * b, 0.01 * b);
  flesh.add(shoulder, -0.026 * b, -upper + 0.01 * b, -0.002 * b, 0.0135 * b, shoulder, 0.026 * b, -upper + 0.012 * b, 0, 0.0135 * b, 0.014 * b);
  /* Forearm: the long thumb-side muscle that starts above the elbow, stretchers outside, benders inside, a sharp bone along the little finger. */
  flesh.add(shoulder, 0.02 * u, -0.74 * upper, 0.006 * u, 0.012 * u, cuff, 0.003 * u, 0.12 * fore, 0.018 * u, 0.0105 * u, 0.016 * u, 0.019 * u, 0.4).bow(elbow, 0.01 * u, 0, 0.008 * u);
  flesh.add(shoulder, 0.022 * u, -0.98 * upper, -0.006 * u, 0.014 * u, cuff, 0.008 * u, 0.1 * fore, -0.002 * u, 0.011 * u, 0.014 * u, 0.018 * u, 0.32).bow(elbow, 0.008 * u, 0, -0.004 * u);
  flesh.add(shoulder, -0.022 * u, -0.98 * upper, 0.002 * u, 0.016 * u, cuff, -0.008 * u, 0.1 * fore, 0.002 * u, 0.011 * u, 0.016 * u, 0.023 * u, 0.3).bow(elbow, -0.008 * u, 0, 0.004 * u);
  flesh.add(elbow, -0.002 * b, -0.04 * b, -0.014 * b, 0.013 * b, cuff, 0, 0.02 * b, -0.016 * b, 0.0115 * b, 0.014 * b);
  flesh.add(elbow, 0, -0.05 * fore, 0.002 * b, 0.026 * b, cuff, 0, 0.08 * fore, 0, 0.02 * b, 0.02 * u);
  /* Wrist, flat like the hand, with the small knob on the little finger side. */
  flesh.add(cuff, 0, 0.05 * b, 0.007 * b, 0.0205 * b, cuff, 0, -0.012 * b, 0.008 * b, 0.021 * b, 0.016 * b);
  flesh.add(cuff, 0, 0.04 * b, -0.01 * b, 0.0185 * b, cuff, 0, -0.012 * b, -0.01 * b, 0.0195 * b, 0.012 * b);
  flesh.add(cuff, 0.009 * b, 0.016 * b, -0.014 * b, 0.0115 * b, cuff, 0.008 * b, 0.004 * b, -0.014 * b, 0.011 * b, 0.008 * b);
}
