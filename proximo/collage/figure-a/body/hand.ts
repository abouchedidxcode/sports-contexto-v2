import type { HandShape } from "../../contract";
import type { Flesh } from "./flesh";
import type { Frame } from "./frame";

type Way = readonly [number, number, number];
/** Knuckle, middle and last joint in degrees towards the palm, and how far the finger leans to the thumb side. */
type Finger = readonly [number, number, number, number];
interface Shape {
  /** Index to little finger. */
  fingers: readonly [Finger, Finger, Finger, Finger];
  /** Directions of the thumb's three bones. x away from the palm, y towards the wrist, z to the thumb side. */
  thumb: readonly [Way, Way, Way];
}

export const HAND_SHAPES: Record<HandShape, Shape> = {
  relaxed: { fingers: [[16, 24, 14, 3], [22, 30, 16, 1], [28, 34, 18, -3], [32, 36, 20, -9]], thumb: [[-0.42, -0.68, 0.6], [-0.3, -0.88, 0.36], [-0.34, -0.92, 0.2]] },
  open: { fingers: [[-4, 7, 5, 15], [-3, 8, 5, 4], [-2, 9, 6, -8], [-2, 10, 7, -23]], thumb: [[-0.22, -0.5, 0.84], [-0.08, -0.52, 0.85], [0.02, -0.4, 0.92]] },
  fist: { fingers: [[82, 98, 58, 1], [86, 100, 58, 0], [88, 100, 58, -2], [90, 98, 58, -5]], thumb: [[-0.62, -0.62, 0.48], [-0.72, -0.62, -0.2], [-0.3, -0.42, -0.86]] },
  hold: { fingers: [[14, 22, 16, 13], [16, 24, 17, 4], [17, 24, 18, -6], [16, 24, 18, -18]], thumb: [[-0.34, -0.42, 0.84], [-0.4, -0.36, 0.84], [-0.52, -0.3, 0.8]] },
  palm: { fingers: [[12, 20, 14, 17], [13, 21, 15, 5], [14, 21, 15, -8], [14, 22, 16, -23]], thumb: [[-0.32, -0.4, 0.86], [-0.36, -0.3, 0.88], [-0.48, -0.2, 0.85]] },
  point: { fingers: [[-2, 4, 3, 2], [76, 96, 54, 0], [84, 98, 56, -2], [88, 96, 56, -5]], thumb: [[-0.58, -0.62, 0.52], [-0.72, -0.68, 0.06], [-0.42, -0.62, -0.66]] },
  grip: { fingers: [[46, 74, 44, 3], [50, 76, 44, 1], [52, 76, 44, -2], [54, 74, 44, -6]], thumb: [[-0.6, -0.5, 0.62], [-0.78, -0.56, 0.3], [-0.7, -0.7, 0.1]] },
  flat: { fingers: [[-6, 5, 3, 9], [-5, 5, 3, 2], [-4, 5, 3, -6], [-4, 6, 4, -15]], thumb: [[-0.16, -0.58, 0.8], [-0.02, -0.68, 0.73], [0.02, -0.72, 0.7]] },
};

/** Knuckles in hand lengths: height above the palm, distance from the wrist, side. Then the three finger bones and the thickness at the root. */
const KNUCKLES = [
  [0.01, -0.462, 0.152, 0.215, 0.135, 0.105, 0.0545],
  [0.016, -0.482, 0.052, 0.24, 0.155, 0.11, 0.056],
  [0.011, -0.466, -0.048, 0.222, 0.148, 0.108, 0.054],
  [0.0, -0.43, -0.142, 0.178, 0.105, 0.096, 0.048],
] as const;
export const FINGERS = 5;
const RAD = Math.PI / 180;

/** Middle line of each finger, four points of three numbers, thumb last. In figure space. */
export class HandBones {
  readonly points = new Float64Array(FINGERS * 4 * 3);
  readonly radius = new Float64Array(FINGERS);
}

/** Palm first, then three bones for every finger, thumb last. */
export function palmFlesh(flesh: Flesh, wrist: Frame, size: number): void {
  for (const [x, y, z, , , , r] of KNUCKLES) {
    flesh.add(wrist, 0.004 * size, -0.04 * size, z * 0.42 * size, 0.056 * size, wrist, x * size, y * size, z * size, r * 1.1 * size, 0.034 * size);
  }
  /* Ball of the thumb, heel of the hand, and the web between thumb and first finger. */
  flesh.add(wrist, -0.03 * size, -0.07 * size, 0.07 * size, 0.05 * size, wrist, -0.05 * size, -0.3 * size, 0.135 * size, 0.045 * size, 0.04 * size, 0.024 * size, 0.45);
  flesh.add(wrist, -0.03 * size, -0.09 * size, -0.08 * size, 0.046 * size, wrist, -0.026 * size, -0.4 * size, -0.12 * size, 0.045 * size, 0.04 * size, 0.012 * size, 0.4);
  flesh.add(wrist, -0.016 * size, -0.2 * size, 0.1 * size, 0.045 * size, wrist, -0.014 * size, -0.37 * size, 0.15 * size, 0.034 * size, 0.045 * size);
}

export function fingerFlesh(flesh: Flesh, wrist: Frame, size: number, shape: HandShape, bones: HandBones): void {
  const { fingers, thumb } = HAND_SHAPES[shape];
  const soft = 0.012 * size;
  const put = (finger: number, joint: number, x: number, y: number, z: number): void => {
    for (let axis = 0; axis < 3; axis++) bones.points[(finger * 4 + joint) * 3 + axis] = wrist.point(axis, x * size, y * size, z * size);
  };
  for (let finger = 0; finger < 4; finger++) {
    const [kx, ky, kz, l0, l1, l2, r] = KNUCKLES[finger] as (typeof KNUCKLES)[number];
    const [a0, a1, a2, lean] = fingers[finger] as Finger;
    const wy = -Math.cos(lean * RAD); const wz = Math.sin(lean * RAD);
    let x: number = kx - 0.006; let y: number = ky; let z: number = kz; let turn = 0;
    put(finger, 0, x, y, z);
    bones.radius[finger] = r * size;
    const lengths = [l0, l1, l2]; const bends = [a0, a1, a2];
    for (let bone = 0; bone < 3; bone++) {
      turn += (bends[bone] as number) * RAD;
      const long = lengths[bone] as number;
      const nx = x - Math.sin(turn) * long; const ny = y + Math.cos(turn) * wy * long; const nz = z + Math.cos(turn) * wz * long;
      const thick = r * (1 - bone * 0.1) * size; const thin = r * (bone === 2 ? 0.7 : 0.88 - bone * 0.1) * size;
      const end = bone === 2 ? 0.94 : 1;
      flesh.add(wrist, x * size, y * size, z * size, thick, wrist, (x + (nx - x) * end) * size, (y + (ny - y) * end) * size, (z + (nz - z) * end) * size, thin, soft, bone === 2 ? 0.004 * size : 0, 0.4);
      x = nx; y = ny; z = nz;
      put(finger, bone + 1, x, y, z);
    }
  }
  let x = -0.018; let y = -0.115; let z = 0.115;
  put(4, 0, x, y, z);
  bones.radius[4] = 0.056 * size;
  const long = [0.2, 0.165, 0.13]; const thick = [0.056, 0.05, 0.05]; const thin = [0.052, 0.046, 0.036];
  for (let bone = 0; bone < 3; bone++) {
    const [dx, dy, dz] = thumb[bone] as Way;
    const span = (long[bone] as number) / Math.hypot(dx, dy, dz);
    const nx = x + dx * span; const ny = y + dy * span; const nz = z + dz * span;
    flesh.add(wrist, x * size, y * size, z * size, (thick[bone] as number) * size, wrist, nx * size, ny * size, nz * size, (thin[bone] as number) * size, soft, bone === 2 ? 0.005 * size : 0, 0.4);
    x = nx; y = ny; z = nz;
    put(4, bone + 1, x, y, z);
  }
}
