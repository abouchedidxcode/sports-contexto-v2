import type { Outfit } from "../dress/outfit";

export type ShoeName = Outfit["shoe"];

/** The shape a shoe is built around. Unit is the length of the foot, the floor is 0, the ankle joint stands over z = 0, toes point to +z, x is the outside. */
export interface Last {
  /** Height of the collar at the back, at the ankle bones and in front. */
  back: number; side: number; front: number;
  /** How far the tongue stands above the collar. */
  tongue: number;
  /** Sole thickness at heel, ball and tip, and how far it stands out. */
  heel: number; ball: number; tip: number; flare: number;
  /** Roundness of the toe box. */
  toe: number;
  /** Padding around the ankle. */
  pad: number;
  /** Rows of laces. */
  laces: number;
}

export const LASTS: Record<ShoeName, Last> = {
  canvas: { back: 0.6, side: 0.57, front: 0.6, tongue: 0.05, heel: 0.085, ball: 0.08, tip: 0.1, flare: 0.006, toe: 0.92, pad: 0.0, laces: 7 },
  court: { back: 0.5, side: 0.42, front: 0.5, tongue: 0.08, heel: 0.11, ball: 0.09, tip: 0.1, flare: 0.01, toe: 0.98, pad: 0.008, laces: 6 },
  tower: { back: 0.64, side: 0.58, front: 0.6, tongue: 0.1, heel: 0.135, ball: 0.1, tip: 0.115, flare: 0.016, toe: 1.02, pad: 0.018, laces: 6 },
  pump: { back: 0.55, side: 0.47, front: 0.54, tongue: 0.11, heel: 0.145, ball: 0.108, tip: 0.12, flare: 0.02, toe: 1.06, pad: 0.016, laces: 5 },
  knit: { back: 0.46, side: 0.36, front: 0.43, tongue: 0.07, heel: 0.14, ball: 0.1, tip: 0.105, flare: 0.022, toe: 0.96, pad: 0.004, laces: 5 },
};

type Three = readonly [number, number, number];

/** Distance to a tapered pill, thinner or wider along x. */
function pill(x: number, y: number, z: number, a: Three, ra: number, b: Three, rb: number, wide: number): number {
  const px = (x - a[0]) / wide; const py = y - a[1]; const pz = z - a[2];
  const vx = (b[0] - a[0]) / wide; const vy = b[1] - a[1]; const vz = b[2] - a[2];
  const size = vx * vx + vy * vy + vz * vz || 1e-9;
  const t = Math.min(1, Math.max(0, (px * vx + py * vy + pz * vz) / size));
  return (Math.hypot(px - vx * t, py - vy * t, pz - vz * t) - (ra + (rb - ra) * t)) * Math.min(1, wide);
}
const melt = (a: number, b: number, soft: number): number => { const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / soft)); return b + (a - b) * h - soft * h * (1 - h); };

/** The leather: heel cup, instep, toe box and the shaft around the ankle. */
export function leather(last: Last, x: number, y: number, z: number): number {
  const { toe, pad } = last;
  let d = pill(x, y, z, [0, 0.19, -0.105], 0.17, [0, 0.13, 0.12], 0.13, 0.84);
  d = melt(d, pill(x, y, z, [0.004, 0.27, -0.03], 0.155, [0.006, 0.155, 0.4], 0.128, 1.06), 0.07);
  d = melt(d, pill(x, y, z, [0.008, 0.12, 0.42], 0.13, [-0.014, 0.108, 0.6], 0.122 * toe, 1.34), 0.07);
  /* The shaft is deeper than wide and pinched above the heel. */
  d = melt(d, pill(x, y, z, [0, 0.24, -0.065], 0.18, [0, 0.42, -0.052], 0.168, 0.8), 0.06);
  d = melt(d, pill(x, y, z, [0, 0.46, -0.055], 0.172 + pad, [0, 0.8, -0.06], 0.184 + pad, 0.86), 0.05);
  return d;
}

/** Half the width of the sole on the outside or inside, along 0 heel to 1 tip. */
const STATIONS = [0, 0.14, 0.28, 0.45, 0.62, 0.76, 0.9, 1];
const OUTSIDE = [0.135, 0.147, 0.14, 0.158, 0.194, 0.203, 0.188, 0.15];
const INSIDE = [0.13, 0.142, 0.126, 0.124, 0.162, 0.188, 0.198, 0.172];
export function soleHalf(share: number, outside: boolean): number {
  const table = outside ? OUTSIDE : INSIDE;
  let i = 0;
  while (i < STATIONS.length - 2 && share > (STATIONS[i + 1] as number)) i++;
  const from = STATIONS[i] as number; const to = STATIONS[i + 1] as number;
  const t = (share - from) / (to - from); const s = t * t * (3 - 2 * t);
  return (table[i] as number) + ((table[i + 1] as number) - (table[i] as number)) * s;
}
const smooth = (from: number, to: number, value: number): number => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Top of the midsole and the underside, along z. */
export const soleTop = (last: Last, z: number): number => last.heel + (last.ball - last.heel) * smooth(-0.1, 0.34, z) + (last.tip - last.ball) * smooth(0.5, 0.7, z) + 0.034 * smooth(0.55, 0.76, z);
export const soleBottom = (z: number): number => 0.042 * smooth(0.48, 0.78, z) ** 1.4 + 0.016 * smooth(-0.2, -0.31, z);
export const HEEL_END = -0.312;
export const TIP_END = 0.772;
