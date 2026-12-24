import { between, clamp, ripple, seeded } from "./random";
import type { Draw } from "./press";
import type { Spot } from "./contour";

/** A felt tip is a bundle of fibres. Each one leaves its own thin line and runs dry on its own. */
export interface StrokeOptions {
  wide: number;
  tint: string;
  seed: number;
  /** 0 fresh, 1 nearly empty. */
  dry?: number;
  /** Thinner towards the start and the end. */
  taper?: number;
}

/** Turns a few points into a smooth, evenly spaced line (Catmull-Rom). */
export function smooth(points: readonly Spot[], gap = 1.6): Spot[] {
  if (points.length < 2) return [...points];
  const line: Spot[] = [];
  const at = (i: number): Spot => points[clamp(i, 0, points.length - 1)] as Spot;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / gap));
    for (let j = 0; j < steps; j++) {
      const share = j / steps;
      const square = share * share;
      const cube = square * share;
      const blend = (p: number, q: number, r: number, s: number): number => 0.5 * (2 * q + (r - p) * share + (2 * p - 5 * q + 4 * r - s) * square + (3 * q - p - 3 * r + s) * cube);
      line.push([blend(a[0], b[0], c[0], d[0]), blend(a[1], b[1], c[1], d[1])]);
    }
  }
  line.push(at(points.length - 1));
  return line;
}

/** One pass of the marker along a line. */
export function stroke(draw: Draw, points: readonly Spot[], { wide, tint, seed, dry = 0.35, taper = 0.25 }: StrokeOptions): void {
  const line = smooth(points);
  const last = line.length - 1;
  if (last < 1) return;
  const random = seeded(seed + 13);
  const press = ripple(seed + 29);
  const normals = line.map((_, i): Spot => {
    const before = line[Math.max(0, i - 1)] as Spot;
    const after = line[Math.min(last, i + 1)] as Spot;
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    return [-(after[1] - before[1]) / length, (after[0] - before[0]) / length];
  });
  const width = (i: number): number => {
    const share = i / last;
    const ends = Math.min(1, Math.min(share, 1 - share) / 0.12);
    return wide * (1 - taper * (1 - ends)) * (0.94 + press(i / 9) * 0.1);
  };
  draw.save();
  draw.strokeStyle = tint;
  draw.lineCap = "round";
  draw.lineJoin = "round";
  const hairs = Math.max(5, Math.round(wide * 1.7));
  const gap = wide / hairs;
  for (let j = 0; j < hairs; j++) {
    const lane = (j + 0.5) / hairs - 0.5;
    const rim = Math.abs(lane) * 2;
    const ends = between(random, 0.9, 1.06) - dry * rim ** 3 * 0.12;
    const starts = random() * 0.03 * (0.4 + rim);
    const skip = ripple(seed + j * 41);
    draw.lineWidth = gap * between(random, 1.35, 2);
    let down = false;
    draw.beginPath();
    for (let i = 0; i <= last; i++) {
      const share = i / last;
      const spent = share ** 2 * dry;
      const lifted = share < starts || share > ends || skip(i / 7) * 0.5 + 0.5 < spent * (0.35 + rim * 0.75) - 0.06;
      if (lifted) { down = false; continue; }
      const [x, y] = line[i] as Spot;
      const [nx, ny] = normals[i] as Spot;
      const off = lane * width(i);
      if (down) draw.lineTo(x + nx * off, y + ny * off); else draw.moveTo(x + nx * off, y + ny * off);
      down = true;
    }
    draw.stroke();
  }
  draw.restore();
}

/** Hand-drawn shapes, as points in a box of 1 by 1. */
export const HAND = {
  under: [[0, 0.42], [0.22, 0.3], [0.5, 0.36], [0.78, 0.28], [1, 0.4]],
  tick: [[0.02, 0.52], [0.16, 0.66], [0.34, 0.96], [0.42, 0.84], [0.66, 0.42], [1, 0.02]],
  ring: [[0.72, 0.06], [0.36, 0.03], [0.07, 0.3], [0.05, 0.68], [0.34, 0.96], [0.72, 0.94], [0.96, 0.62], [0.93, 0.26], [0.62, 0.03], [0.4, 0.1]],
  zigzag: [[0, 0.62], [0.16, 0.08], [0.2, 0.52], [0.42, 0.02], [0.38, 0.6], [0.78, 0.06], [0.56, 0.86], [1, 0.8]],
  loops: [[0, 0.7], [0.2, 0.12], [0.3, 0.3], [0.16, 0.88], [0.46, 0.2], [0.54, 0.4], [0.38, 0.94], [0.74, 0.24], [0.8, 0.46], [0.68, 0.9], [1, 0.5]],
  arrow: [[0, 0.2], [0.3, 0.12], [0.62, 0.34], [0.8, 0.86]],
  arrowHead: [[0.54, 0.72], [0.82, 0.98], [0.98, 0.58]],
  strike: [[0, 0.62], [0.3, 0.44], [0.66, 0.56], [1, 0.36]],
} as const satisfies Record<string, readonly Spot[]>;

/** Places a hand shape in a box. */
export const inBox = (shape: readonly Spot[], x: number, y: number, width: number, height: number): Spot[] => shape.map(([px, py]) => [x + px * width, y + py * height]);
