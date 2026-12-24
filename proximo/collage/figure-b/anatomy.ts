import type { Vector3 } from "three";
import type { Rig, Side } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, mix, rotate, Surface, v, type Axes } from "./loft";

type Section = readonly [station: number, width: number, depth: number, centre: number];

/** Profiles in units of the biceps / knee. Station one is the hinge, two the far end.
 * Off-centre sections make an asymmetric silhouette even before the muscle passes. */
const arm: Section[] = [
  [-0.198, 0.04, 0.04, 0],
  [-0.17, 0.592, 0.581, 0],
  [-0.122, 0.895, 0.883, 0],
  [-0.068, 1.07, 1.062, 0],
  [0.04, 1.158, 1.166, 0],
  [0.116, 1.183, 1.197, -0.01],
  [0.212, 1.182, 1.146, -0.013],
  [0.3, 1.069, 1.061, -0.046],
  [0.38, 0.974, 1.058, -0.053],
  [0.473, 0.948, 1.113, -0.016],
  [0.588, 0.921, 1.128, -0.012],
  [0.66, 0.902, 1.102, -0.034],
  [0.748, 0.824, 1.009, -0.059],
  [0.838, 0.723, 0.844, -0.092],
  [0.9, 0.72, 0.768, -0.069],
  [0.95, 0.764, 0.735, -0.052],
  [1, 0.773, 0.74, -0.02],
  [1.046, 0.783, 0.744, 0.019],
  [1.113, 0.836, 0.813, 0.033],
  [1.19, 0.852, 0.881, 0.051],
  [1.27, 0.837, 0.89, 0.049],
  [1.365, 0.786, 0.853, 0.022],
  [1.451, 0.727, 0.758, -0.006],
  [1.6, 0.631, 0.633, -0.02],
  [1.739, 0.566, 0.546, -0.025],
  [1.881, 0.527, 0.501, -0.009],
  [1.944, 0.564, 0.502, 0.008],
  [2, 0.55, 0.474, 0.02],
  [2.06, 0.361, 0.381, 0],
];
const leg: Section[] = [
  [-0.02, 1.21, 1.136, 0],
  [0.061, 1.423, 1.371, 0],
  [0.144, 1.47, 1.51, 0.04],
  [0.244, 1.497, 1.579, 0.04],
  [0.354, 1.503, 1.545, 0.039],
  [0.48, 1.422, 1.51, 0.051],
  [0.586, 1.327, 1.411, 0.105],
  [0.691, 1.187, 1.29, 0.101],
  [0.784, 1.067, 1.113, 0.088],
  [0.843, 1.006, 0.996, 0.04],
  [0.908, 0.923, 0.943, 0.021],
  [0.969, 0.947, 0.957, 0.061],
  [1, 0.943, 0.982, 0.073],
  [1.055, 0.937, 0.931, 0.072],
  [1.102, 0.871, 0.89, 0.047],
  [1.161, 0.864, 0.895, 0.02],
  [1.201, 0.89, 0.939, -0.015],
  [1.28, 0.974, 1.041, -0.112],
  [1.342, 1.001, 1.081, -0.14],
  [1.426, 0.987, 1.064, -0.159],
  [1.488, 0.922, 0.993, -0.164],
  [1.56, 0.842, 0.925, -0.134],
  [1.63, 0.762, 0.831, -0.112],
  [1.709, 0.675, 0.784, -0.082],
  [1.798, 0.601, 0.721, -0.086],
  [1.904, 0.594, 0.684, -0.052],
  [1.964, 0.673, 0.691, -0.022],
  [2, 0.662, 0.688, 0],
  [2.109, 0.61, 0.574, 0.072],
];

function biceps(p: Vector3, t: number, u: number, z: number, bend: number, r: number): void {
  const crown = hump((t - 0.103 + 0.067 * u) * 3.92);
  const peak = hump((t - 0.583 + bend * 0.116 + 0.051 * u) * 3.931);
  const triceps = hump((t - 0.513 - 0.129 * u) * 2.84);
  const brachial = hump((t - 0.625) * 3.41) * hump((u - 0.913) * 4.93);
  p.x += r * (0.133 * crown + 0.076 * triceps + 0.069 * brachial);
  p.z += r * (Math.max(z, 0) * peak * (0.144 + 0.338 * bend) - 0.133 * triceps * Math.max(0, -z));
  const notch = hump((t - 0.298 - 0.125 * u) * 13.22) * hump((z - 0.719) * 2.9);
  const tendon = hump((u - 0.54) * 5.8) * hump((t - 0.86) * 5.02);
  p.z += r * z * (0.071 * brachial - 0.125 * notch - 0.075 * tendon);
  const extensor = hump((t - 1.243 + u * 0.114) * 3.969);
  const trough = hump((u - 0.531 + (t - 1.3) * 0.72) * 5.65) * hump((t - 1.38) * 2.86);
  p.x += r * (0.098 * extensor - 0.058 * tendon);
  p.z += r * z * (0.074 * extensor - 0.131 * trough - 0.158 * hump((t - 1.006 + u * 0.052) * 23) * Math.max(z, 0));
}

function quads(p: Vector3, t: number, u: number, z: number, bend: number, r: number): void {
  const lateral = hump((t - 0.492 - 0.159 * u) * 2.75) * hump((u - 0.778) * 2.22);
  const medial = hump((t - 0.759 - 0.067 * u) * 5.32) * hump((u + 0.743) * 2.67);
  const rectus = hump((u - 0.062 + 0.28 * (t - 0.5)) * 2.17) * hump((t - 0.49) * 2.533);
  p.x += r * (0.13 * lateral - 0.185 * medial);
  p.z += r * Math.max(z, 0) * (0.131 * lateral + 0.184 * medial + 0.154 * rectus);
  const kneecap = hump((t - 0.989 - 0.031 * u) * 8.94) * hump(u * 1.71);
  const hollow = hump((t - 1.098 + 0.034 * u) * 12.54) * hump((Math.abs(u) - 0.637) * 4.48);
  const tibia = hump((u - 0.163 + 0.11 * (t - 1.31)) * 4.2) * hump((t - 1.455) * 1.936);
  p.z += r * Math.max(0, z) * ((0.174 + 0.085 * bend) * kneecap - 0.124 * hollow + 0.078 * tibia);
  const diamond = hump((t - 1.39 + 0.096 * u) * 4.52);
  const tendon = hump((t - 1.78) * 4.327);
  p.x += r * u * (diamond * 0.114 - tendon * 0.127 * Math.max(-z, 0));
  p.z += r * Math.min(0, z) * (0.124 * diamond - 0.103 * hump(u * 3.16) * diamond + 0.105 * tendon);
}

/** Carry one ring continuously across each hinge, rotating its plane through the
 * bend. Compress the inside of the bend while keeping the outer elbow / patella. */
export function limb(mesh: Loft, rig: Rig, side: Side, g: Girth, isArm: boolean, cover: number, sleeve: boolean): void {
  const { turn, at, bones } = rig;
  const root = isArm ? (`shoulder${side}` as const) : (`hip${side}` as const);
  const joint = isArm ? (`elbow${side}` as const) : (`knee${side}` as const);
  const a = v(at[root]),
    b = v(at[joint]),
    c = isArm ? v(at[`wrist${side}`]) : v(at[`ankle${side}`]);
  const top = frame(a, b, rotate(turn[root], 0, 0, 1)),
    bottom = frame(b, c, rotate(turn[joint], 0, 0, 1));
  const bend = clamp((1 - top.y.dot(bottom.y)) * 0.677);
  const r = isArm ? g.upperArm : g.knee;
  const sign = side === "L" ? 1 : -1;
  const thumb = isArm ? rotate(turn[`wrist${side}`], 0, 0, 1) : bottom.z;
  const pronation = Math.atan2(thumb.dot(bottom.x), thumb.dot(bottom.z));
  mesh.begin(24, isArm ? (sleeve ? Surface.Sleeve : Surface.Arm) : Surface.Leg, sign);
  for (const [t, w, d, o] of isArm ? arm : leg) {
    const centre = t < 1 ? a.clone().lerp(b, t) : b.clone().lerp(c, t - 1);
    const blend = clamp((t - 0.846) / 0.308);
    let axes: Axes =
      blend === 0
        ? top
        : blend === 1
          ? bottom
          : {
              x: top.x,
              y: top.y.clone().lerp(bottom.y, blend).normalize(),
              z: top.z.clone().lerp(bottom.z, blend).normalize(),
            };
    if (isArm && t > 1.22) {
      const twist = pronation * clamp((t - 1.22) * 1.232);
      const lateral = bottom.x.clone().multiplyScalar(Math.cos(twist)).addScaledVector(bottom.z, -Math.sin(twist));
      const forward = bottom.z.clone().multiplyScalar(Math.cos(twist)).addScaledVector(bottom.x, Math.sin(twist));
      axes = { x: lateral, y: bottom.y, z: forward };
    }
    const endMass = isArm ? g.wrist / 0.555 : g.ankle / 0.67;
    const end = clamp((t - 1.27) * 1.67);
    const hidden = isArm ? 1 : clamp((t - 0.43 * cover) / (0.44 * cover));
    const size =
      (0.036 + 0.964 * hidden) * mix(r, endMass, end) * (isArm ? 1 : 1 + (bones.mass - 0.5) * 0.31 * clamp((0.91 - t) * 2.61));
    mesh.ring(centre, axes, w * size, d * size, t, (x, z, _angle, p): void => {
      p.z += o * size;
      p.x *= sign;
      if (isArm) biceps(p, t, x * sign, z, bend, r);
      else quads(p, t, x * sign, z, bend, r);
      p.x *= sign;
      const inside = isArm ? Math.max(z, 0) : Math.max(-z, 0);
      p.z *= 1 - 0.31 * inside * hump((t - 1) * 5.8) * bend;
    });
  }
  mesh.end();
}
