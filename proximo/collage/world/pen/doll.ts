import type { Point } from "../../contract";

/**
 * One link of a paper chain: somebody in a loose 1990s uniform, arms out, holding hands with the next. Always the same one, so it tells
 * nothing about anybody. One wide, feet at y = 0, up is negative. The right half is drawn, the left is its mirror, as if cut from folded paper.
 */
type Line = readonly Point[];
/** Scissors turn sharply here, everywhere else they run on in a curve. */
const SHARP = Number.NaN;
const HALF: Line = [
  [0, -2.262], [0.05, -2.256], [0.092, -2.226], [0.112, -2.17], [0.113, -2.105], [0.1, -2.04], [0.079, -1.995], [0.07, -1.962],
  [0.08, -1.922], [0.128, -1.892], [0.212, -1.868], [0.292, -1.836], [0.346, -1.772], [0.366, -1.69], [0.376, -1.596], [0.404, -1.492], [0.438, -1.418], [0.466, -1.362], [0.5, -1.344],
  [SHARP, 0], [0.5, -1.216], [SHARP, 0], [0.462, -1.214], [0.42, -1.256], [0.364, -1.332], [0.312, -1.434], [0.284, -1.536], [0.25, -1.628],
  [0.238, -1.52], [0.218, -1.4], [0.206, -1.286], [0.212, -1.21], [0.252, -1.06], [0.292, -0.88], [0.322, -0.742], [0.33, -0.668], [SHARP, 0],
  [0.276, -0.652], [SHARP, 0], [0.272, -0.594], [0.292, -0.496], [0.291, -0.404], [0.268, -0.296], [0.246, -0.226], [SHARP, 0], [0.262, -0.206], [0.262, -0.134], [0.3, -0.092], [0.362, -0.058], [0.384, -0.026], [0.38, 0], [SHARP, 0],
  [0.168, 0], [SHARP, 0], [0.156, -0.04], [0.164, -0.1], [0.156, -0.206], [SHARP, 0], [0.16, -0.23], [0.144, -0.33], [0.13, -0.45], [0.136, -0.55], [0.142, -0.638], [SHARP, 0],
  [0.066, -0.648], [SHARP, 0], [0.044, -0.79], [0, -0.932],
];

/** A soft curve through every point, with one more between each pair. A row that starts with `SHARP` makes the point before it a corner. */
function curve(line: Line): Point[] {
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
/** The drawn half and its mirror. Both ends lie on the fold. */
const unfold = (half: Line): Point[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]): Point => [-x, y])];
const both = (line: Line): Point[][] => [line.map(([x, y]): Point => [x, y]), line.map(([x, y]): Point => [-x, y])];

export const LINK: Line = unfold(curve(HALF));
export const LINK_HEIGHT = 2.262;

const NECKLINE: Line = [[0.1, -1.9], [0.062, -1.818], [0, -1.762]];
const ARMHOLE: Line = [[0.228, -1.862], [0.2, -1.77], [0.206, -1.69], [0.247, -1.622]];
/** What is printed on somebody who was found. */
export const JERSEY: Line = unfold([...[...NECKLINE].reverse(), ...ARMHOLE, [0.238, -1.52], [0.218, -1.4], [0.206, -1.286], [0.208, -1.236], [0, -1.222]]);
export const SHORTS: Line = unfold([[0, -1.226], [0.21, -1.24], [0.212, -1.21], [0.252, -1.06], [0.292, -0.88], [0.322, -0.742], [0.33, -0.668], [0.276, -0.652], [0.142, -0.638], [0.066, -0.648], [0.044, -0.79], [0, -0.932]]);
export const SHOES: readonly Line[] = both([[0.156, -0.206], [0.262, -0.206], [0.262, -0.134], [0.3, -0.092], [0.362, -0.058], [0.384, -0.026], [0.38, 0], [0.168, 0], [0.156, -0.04], [0.164, -0.1]]);

/** What the scissors did not say: neck, armholes, belt, side stripes and shoes, drawn in chalk. */
export const SEAMS: readonly Line[] = [
  [...NECKLINE, ...[...NECKLINE].reverse().slice(1).map(([x, y]): Point => [-x, y])],
  [[-0.206, -1.268], [0, -1.252], [0.206, -1.268]], [[-0.21, -1.222], [0, -1.206], [0.21, -1.222]],
  ...both(ARMHOLE), ...both([[0.186, -1.2], [0.222, -1.02], [0.258, -0.83], [0.278, -0.68]]),
  ...both([[0.156, -0.198], [0.21, -0.182], [0.258, -0.196]]), ...both([[0.162, -0.036], [0.27, -0.042], [0.38, -0.032]]),
];
