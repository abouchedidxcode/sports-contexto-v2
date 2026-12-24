import { boundsOf, simplify, turnOf } from "../geometry";
import type { Point } from "../geometry";
import { seedOf, wander } from "../seed";
import type { Seed } from "../seed";
import { distanceField, levelLines } from "../raster/field";
import { coverageOf, viewOf } from "../raster/plane";
import type { Art } from "./pen";

export interface CutOptions {
  /** Paper left standing round the drawing, in its own units. */
  border: number;
  seed?: Seed;
  /** Length of the straight snips compared to the border. 1 is a careful hand, 2 a quick one. */
  haste?: number;
  /** Cuts out gaps wider than this many borders. Left out: gaps stay paper. */
  gaps?: number;
}

/**
 * Cuts round a drawing with scissors: the border keeps its distance, in short straight snips.
 * The first outline is the outside, clockwise, the others are gaps to leave open.
 */
export function cutAround(shapes: readonly (readonly Point[])[], options: CutOptions): Point[][] {
  const { border, seed = 1, haste = 1, gaps } = options;
  const box = boundsOf(...shapes);
  const scale = Math.min(6 / border, 230 / Math.max(box.width, box.height));
  const view = viewOf(box, scale, border * 1.3 + 2 / scale);
  // Shapes may run either way round here, so each one counts by itself.
  const same = shapes.map((points) => (turnOf(points) < 0 ? [...points].reverse() : points));
  const away = distanceField(coverageOf(same, view), view.width, view.height);
  const lines = levelLines(away, view, border * scale).sort((a, b) => Math.abs(turnOf(b)) - Math.abs(turnOf(a)));
  const [push, slide] = [wander(seedOf(seed, 731)), wander(seedOf(seed, 732))];
  return lines.flatMap((line, i) => {
    const isOutside = i === 0;
    if (!isOutside && turnOf(line) > 0) return [];
    const area = Math.abs(turnOf(line)) / 2;
    if (!isOutside && (gaps === undefined || area < (gaps * border) ** 2)) return [];
    // A closed line has no ends, so it is thinned in two halves between its two farthest points.
    const first = line[0] as Point;
    let far = 0;
    line.forEach((at, k) => { const best = line[far] as Point; if (Math.hypot(at[0] - first[0], at[1] - first[1]) > Math.hypot(best[0] - first[0], best[1] - first[1])) far = k; });
    const facets = [...simplify(line.slice(0, far + 1), border * 0.2 * haste).slice(0, -1), ...simplify([...line.slice(far), first], border * 0.2 * haste).slice(0, -1)];
    return [facets.map(([x, y], k): Point => [x + push(k * 1.7 + i * 40) * border * 0.17, y + slide(k * 1.7 + i * 40) * border * 0.17])];
  });
}

/** Everything a drawing prints, for cutting round it. Dots never stick out, so they do not count. */
export const inkOf = (art: Art): (readonly Point[])[] => art.layers.flatMap((layer) => (layer.kind === "shade" ? [] : layer.shapes));
