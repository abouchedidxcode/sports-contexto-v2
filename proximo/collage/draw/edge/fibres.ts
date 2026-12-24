import { pathOf } from "../geometry";
import type { Point } from "../geometry";
import { between, seeded } from "../seed";
import type { Seed } from "../seed";
import type { Trace } from "./trace";

/** Loose fibres and the nap of the core, as open lines to stroke. */
export interface Fluff {
  /** Fibres that hang over the edge. About 0.35 units wide, in the colour of the core. */
  loose: Point[][];
  /** Fibres lying on the core that catch the light, and the hollows between them. */
  lit: Point[][];
  shade: Point[][];
}

const arc = (from: Point, angle: number, long: number, bend: number): Point[] => {
  const points: Point[] = [from];
  let [x, y] = from;
  for (let i = 1; i <= 3; i++) {
    const heading = angle + bend * (i - 2) * 0.5;
    x += (Math.cos(heading) * long) / 3;
    y += (Math.sin(heading) * long) / 3;
    points.push([x, y]);
  }
  return points;
};

/** `density` 1 is a normal poster paper, 0.4 a hard magazine sheet, 2 a soft blotting paper. */
export function fluffOf(trace: Trace, seed: Seed, unit = 1, density = 1): Fluff {
  const random = seeded(seed, 301);
  const out: Fluff = { loose: [], lit: [], shade: [] };
  trace.points.forEach((outer, i) => {
    const away = trace.rim[i];
    if (!away) return;
    const inner = trace.face[i] as Point;
    const band = Math.hypot(inner[0] - outer[0], inner[1] - outer[1]);
    const out2 = Math.atan2(away[1], away[0]);
    // A clean rip has a fringe here and there, not a beard: loose fibres come where the core is wide.
    if (random() < (0.014 + 0.026 * Math.min(1, band / (3 * unit))) * density) {
      const long = between(random, 0.3, 0.9 + random() ** 4 * 2.6) * unit;
      const start: Point = [outer[0] - away[0] * 0.6 * unit, outer[1] - away[1] * 0.6 * unit];
      out.loose.push(arc(start, out2 + (random() - 0.5) * 2.3, long + 0.6 * unit, (random() - 0.5) * 1.8));
    }
    const strokes = Math.min(4, (band / unit) * 0.5 * density);
    for (let left = strokes; left > 0; left--) {
      if (left < 1 && random() > left) break;
      const share = random();
      const at: Point = [outer[0] + (inner[0] - outer[0]) * share, outer[1] + (inner[1] - outer[1]) * share];
      const long = between(random, 0.7, 2.6) * unit;
      (random() < 0.5 ? out.lit : out.shade).push(arc(at, out2 + (random() - 0.5) * 2.6, Math.min(long, band * 0.9 + 0.4 * unit), (random() - 0.5) * 1.6));
    }
  });
  return out;
}

/** Many short lines as one path, ready for a single `stroke`. */
export const linesPath = (lines: readonly (readonly Point[])[], digits = 2): string => lines.map((line) => pathOf(line, false, digits)).join("");
