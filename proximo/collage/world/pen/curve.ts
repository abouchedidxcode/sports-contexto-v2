import type { Point } from "../../contract";

/** Shapes cut with scissors. Half of one is written down, the other half is its mirror, as if cut from folded paper. */
export type Line = readonly Point[];
/** Written after a corner: the scissors turn sharply there. Everywhere else they run on in a curve. */
export const SHARP: Point = [Number.NaN, 0];

/** A soft curve through every point, with one more between each pair. */
export function curved(line: Line): Point[] {
  const points: Point[] = [];
  const corner: boolean[] = [];
  for (const point of line) if (Number.isNaN(point[0])) corner[points.length - 1] = true; else points.push(point);
  const last = points.length - 1;
  const at = (i: number): Point => points[Math.min(last, Math.max(0, i))] as Point;
  return points.flatMap((from, i) => {
    if (i === last) return [from];
    const to = at(i + 1);
    const before = corner[i] ? from : at(i - 1);
    const after = corner[i + 1] ? to : at(i + 2);
    const middle = (axis: 0 | 1): number => (9 * (from[axis] + to[axis]) - before[axis] - after[axis]) / 16;
    return [from, [middle(0), middle(1)]];
  });
}
/** The drawn right half and its mirror. Both ends lie on the fold. */
export const mirrored = (half: Line): Point[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]): Point => [-x, y])];

/** Every corner a little further out, for the paper the scissors leave around a drawing. Works for either way round. */
export function grown(ring: Line, by: number): Point[] {
  const turning = Math.sign(ring.reduce((sum, [x, y], i) => { const [nextX, nextY] = ring[(i + 1) % ring.length] as Point; return sum + x * nextY - nextX * y; }, 0));
  return ring.map(([x, y], i): Point => {
    const before = ring[(i + ring.length - 1) % ring.length] as Point;
    const after = ring[(i + 1) % ring.length] as Point;
    const [alongX, alongY] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(alongX, alongY) || 1;
    return [x + (alongY / long) * by * turning, y - (alongX / long) * by * turning];
  });
}
