import { Vector3 } from "three";
import type { Cut, Rig, Side } from "../contract/figure";
import { clamp, frame, hump, Loft, rotate, Surface, v, type Axes } from "./loft";

const lasts: Record<Cut, readonly [top: number, sole: number, width: number, eyelets: number]> = {
  belted: [0.505, 0.067, 0.84, 6],
  short: [0.418, 0.077, 0.925, 5],
  loose: [0.532, 0.107, 1, 5],
  baggy: [0.49, 0.119, 1.057, 4],
  slim: [0.37, 0.122, 0.976, 4],
};

const shape = [
  [-0.26, 0.012, 0.73],
  [-0.241, 0.116, 0.91],
  [-0.195, 0.18, 1],
  [-0.118, 0.204, 0.96],
  [-0.04, 0.21, 0.89],
  [0.038, 0.212, 0.92],
  [0.116, 0.21, 1],
  [0.191, 0.21, 0.817],
  [0.276, 0.212, 0.65],
  [0.36, 0.222, 0.493],
  [0.44, 0.236, 0.378],
  [0.55, 0.238, 0.292],
  [0.648, 0.218, 0.258],
  [0.708, 0.174, 0.223],
  [0.752, 0.111, 0.187],
  [0.772, 0.046, 0.156],
  [0.779, 0.003, 0.14],
] as const;
const profile = [
  [-1, 0, 0],
  [-0.613, 0.387, 0],
  [-0.32, 0.68, 0],
  [-0.16, 0.84, 0],
  [-0.077, 0.923, 0],
  [-0.007, 0.986, 0],
  [0.019, 1.02, 0],
  [0.031, 1.018, 0],
  [0.119, 1.01, 0],
  [0.13, 0.98, 0],
  [0.14, 0.97, 0.03],
  [0.21, 0.987, 0.12],
  [0.32, 0.97, 0.35],
  [0.51, 0.919, 0.66],
  [0.7, 0.857, 0.85],
  [0.87, 0.7, 0.958],
  [0.96, 0.426, 0.99],
  [1, 0, 1],
] as const;

/** Rubber sole, rolled leather upper and heel in a single closed last. Coordinates on the last
 * are distance down the foot and height up the vamp, with a fixed transition at the welt. */
export function sneaker(mesh: Loft, rig: Rig, side: Side, cut: Cut): void {
  const q = rig.turn[`ankle${side}`],
    ankle = v(rig.at[`ankle${side}`]),
    outside = side === "L" ? 1 : -1;
  const [top, sole, width, eyelets] = lasts[cut],
    length = rig.bones.foot * 0.978;
  const back = rotate(q, 0, 0, 1),
    up = rotate(q, 0, 1, 0),
    right = rotate(q, 1, 0, 0);
  // Turn the sole slightly toward the lens, but flex its toe independently on push-off.
  const toeAxis = rotate(rig.turn[`toe${side}`], 0, 0, 1);
  const curl = Math.atan2(toeAxis.dot(up), toeAxis.dot(back));
  const tilt = 0.083;
  const front = back.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, -Math.sin(tilt));
  const rise = up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(back, Math.sin(tilt));
  const base = ankle.clone().addScaledVector(up, -rig.bones.ankle + length * 0.033);
  const at = (x: number, y: number, z: number): Vector3 =>
    base
      .clone()
      .addScaledVector(right, x * length)
      .addScaledVector(rise, y * length)
      .addScaledVector(front, z * length);
  const axes: Axes = { x: right, y: rise, z: front };
  const height = (t: number, h: number): number => h * (top * 0.74 + 0.028 * hump((t - 0.114) * 9)) + 0.022;
  const rocker = (t: number): number => Math.max(0, t - 0.56) ** 2 * 0.51 + 0.392 * Math.min(t, 0) ** 2;
  // Sweep each horizontal loop around the perimeter, retaining the angular coordinates for panel seams.
  mesh.begin(32, Surface.Shoe);
  for (const [t, widthFactor, lift] of profile) {
    const centre = at(0, 0, 0);
    mesh.ring(centre, axes, 1, 1, t, (_sx, _sz, a, p): void => {
      const index = Math.round((Math.abs(a) * 16) / Math.PI);
      const [z, w, h] = shape[16 - index]!;
      const shrink = 0.997 - 0.025 * lift;
      const taper = 1 + (0.132 * hump((z - 0.292) * 3.2) - 0.095) * lift;
      const arc = index === 16 || index === 0 ? 0 : Math.sign(a);
      const heelInset = 0.01 * hump((z - 0.034) * 6.85);
      p.x = length * (arc * widthFactor * (w - heelInset) * width * 0.93 * taper - outside * 0.024 * hump((z - 0.68) * 3));
      p.z = length * z * shrink;
      const start = t < 0 ? 0.0016 * hump((t + 0.316) * 4.5) : t < 0.13 ? (sole * t) / 0.13 : sole;
      p.y = length * (start + height(z, h) * lift + rocker(z));
      if (t === 1) p.x = -length * outside * 0.024 * hump((z - 0.68) * 3);
      if (z > 0.36 && curl !== 0) {
        const a = curl * clamp((z - 0.36) * 6.8);
        const dy = p.y - length * 0.102,
          dz = p.z - length * 0.431;
        p.z += dz * (Math.cos(a) - 1) - dy * Math.sin(a);
        p.y += dz * Math.sin(a) + dy * (Math.cos(a) - 1);
      }
    });
  }
  mesh.end();

  const tongueTop = height(0.116, 1) + sole + 0.045;
  const tongueBase = at(0, 0.18, 0.5),
    tip = at(0, tongueTop, 0.133);
  const tongueAxes = frame(tongueBase, tip, rise.clone().add(front));
  mesh.begin(14, Surface.Tongue);
  for (const [t, w] of [
    [0, 0.08],
    [0.24, 0.108],
    [0.77, 0.117],
    [0.919, 0.131],
    [0.97, 0.121],
    [1, 0.082],
    [1.005, 0.005],
  ] as const) {
    mesh.ring(tongueBase.clone().lerp(tip, t), tongueAxes, length * w, length * 0.034, t);
  }
  mesh.end();

  for (let i = 0; i < eyelets; i++) {
    const t = 0.09 + (0.713 * i) / (eyelets - 1);
    const centre = tongueBase
      .clone()
      .lerp(tip, t)
      .addScaledVector(tongueAxes.z, length * 0.05);
    const laceAxes = frame(centre, centre.clone().add(right), tongueAxes.z);
    mesh.begin(6, Surface.Lace);
    for (let j = -3; j <= 3; j++) {
      const u = j / 3;
      const origin = centre
        .clone()
        .addScaledVector(right, length * u * 0.162)
        .addScaledVector(tongueAxes.z, -length * u * u * 0.072)
        .addScaledVector(tongueAxes.y, length * u * (i % 2 ? 0.028 : -0.028));
      mesh.ring(origin, laceAxes, length * 0.014, length * 0.0117, u);
    }
    mesh.end();
  }
}
