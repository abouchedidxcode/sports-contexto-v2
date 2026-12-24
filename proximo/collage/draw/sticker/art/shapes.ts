import type { Point } from "../../geometry";
import { between, seeded } from "../../seed";
import type { Seed } from "../../seed";
import { shape } from "../pen";
import type { Shape } from "../pen";

/** Shapes every drawing needs, never quite perfect. */

export const poly = (points: readonly Point[]): Shape => shape(points.map(([x, y]) => `${x},${y}*`).join(" "));

/** A circle as a hand draws it. `flat` squeezes it into an ellipse. */
export function round(cx: number, cy: number, radius: number, flat = 1, seed: Seed = 1): Shape {
  const random = seeded(`${seed} ${cx} ${cy}`, 801);
  const count = 10;
  return shape(Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * Math.PI * 2 - Math.PI / 2;
    const reach = radius * (1 + between(random, -0.012, 0.012));
    return `${cx + Math.cos(turn) * reach},${cy + Math.sin(turn) * reach * flat}`;
  }).join(" "));
}

/** A box with soft corners. */
export function rounded(x: number, y: number, width: number, height: number, radius: number): Shape {
  const [r, b, k] = [x + width, y + height, radius * 0.3];
  return shape([
    [x + radius, y, 1], [r - radius, y, 1], [r - k, y + k, 0], [r, y + radius, 1], [r, b - radius, 1], [r - k, b - k, 0],
    [r - radius, b, 1], [x + radius, b, 1], [x + k, b - k, 0], [x, b - radius, 1], [x, y + radius, 1], [x + k, y + k, 0],
  ].map(([px, py, corner]) => `${px},${py}${corner ? "*" : ""}`).join(" "));
}

/** A star with `points` tips. `uneven` 0 is a machine, 1 a pair of scissors. */
export function starry(cx: number, cy: number, outer: number, inner: number, points = 5, options: { turn?: number; uneven?: number; seed?: Seed } = {}): Shape {
  const { turn = -90, uneven = 0.4, seed = 1 } = options;
  const random = seeded(seed, 811);
  return poly(Array.from({ length: points * 2 }, (_, i): Point => {
    const isTip = i % 2 === 0;
    const angle = ((turn + (i * 180) / points) * Math.PI) / 180 + between(random, -0.09, 0.09) * uneven * (5 / points);
    const reach = (isTip ? outer : inner) * (1 + between(random, -0.13, 0.07) * uneven);
    return [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach];
  }));
}

/** Text of a point list, for shapes put together in code. */
export const spec = (points: readonly (readonly [number, number, boolean?])[]): string => points.map(([x, y, corner]) => `${Math.round(x * 100) / 100},${Math.round(y * 100) / 100}${corner ? "*" : ""}`).join(" ");
