import { resample, smoothPoints } from "../geometry";
import type { Point } from "../geometry";
import { mix, ramp, seedOf, wander } from "../seed";
import type { Seed } from "../seed";

/** What a layer is printed in. The palette decides later which colour that is. */
export type InkRole = "one" | "two" | "paper" | "pale" | "ink";

/** A layer of a drawing, from the bottom up. Coordinates are those of the drawing, y down. */
export type ArtLayer =
  /** Flat colour. It slips a little when printed, the line does not. */
  | { readonly kind: "flat"; readonly ink: InkRole; readonly shapes: readonly (readonly Point[])[] }
  /** Dots growing from tone `low` at `from` to `high` at `to`. */
  | { readonly kind: "shade"; readonly shapes: readonly (readonly Point[])[]; readonly from: Point; readonly to: Point; readonly low: number; readonly high: number }
  /** The ink line, as shapes to fill. */
  | { readonly kind: "line"; readonly shapes: readonly (readonly Point[])[] };

export interface Art {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly layers: readonly ArtLayer[];
  /** The point that stays where it is when the thing turns or opens. The middle unless the drawing says otherwise. */
  readonly pivot: Point;
}

/** A shape by the points it runs through. */
export interface Shape {
  /** The closed outline. */
  readonly line: readonly Point[];
  /** Its smooth stretches, from corner to corner. */
  readonly runs: readonly (readonly Point[])[];
  readonly isClosed: boolean;
}

/** `"10,20 30,5* 50,20"`: points the line runs through, softly, or with a corner where there is a star. */
export function shape(spec: string, isClosed = true): Shape {
  const nodes = spec.trim().split(/\s+/).map((text) => {
    const isCorner = text.endsWith("*");
    const [x, y] = (isCorner ? text.slice(0, -1) : text).split(",").map(Number) as [number, number];
    return { at: [x, y] as Point, isCorner };
  });
  const first = nodes.findIndex(({ isCorner }) => isCorner);
  if (isClosed && first < 0) {
    const line = smoothPoints(nodes.map(({ at }) => at), 10, true);
    return { line, runs: [[...line, line[0] as Point]], isClosed };
  }
  const turned = isClosed ? [...nodes.slice(first), ...nodes.slice(0, first), nodes[first] as (typeof nodes)[number]] : nodes;
  const runs: Point[][] = [];
  let run: Point[] = [];
  turned.forEach(({ at, isCorner }, i) => {
    run.push(at);
    if (i > 0 && (isCorner || i === turned.length - 1)) { runs.push(run.length > 2 ? smoothPoints(run, 10) : run); run = [at]; }
  });
  const line = runs.flatMap((part, i) => (i === runs.length - 1 && !isClosed ? part : part.slice(0, -1)));
  return { line, runs, isClosed };
}

export interface LineFeel {
  weight?: number;
  /** Share of the width at the start and at the end. */
  taper?: readonly [number, number];
  /** How much heavier the line gets on the side away from the light. 0 for lines inside a drawing. */
  body?: number;
  shake?: number;
  seed?: Seed;
}

/** One stroke of a brush pen as a shape: it swells in the shade, thins in the light and trembles a little. */
export function inkRibbon(line: readonly Point[], feel: LineFeel = {}): Point[] {
  const { weight = 2.6, taper = [0.7, 0.7], body = 0.3, shake = 1, seed = 1 } = feel;
  const mid = resample(line, Math.max(0.7, weight * 0.42));
  const last = mid.length - 1;
  const key = seedOf(seed, Math.round((mid[0] as Point)[0] * 97 + (mid[last] as Point)[1] * 53 + last));
  const [sideways, along, swell, rough] = [wander(key, 1), wander(key, 2), wander(key, 3), wander(key, 4)];
  let walked = 0;
  const marks = mid.map((at, i) => { if (i) walked += Math.hypot(at[0] - (mid[i - 1] as Point)[0], at[1] - (mid[i - 1] as Point)[1]); return walked; });
  const long = walked || 1;
  const shaken = mid.map(([x, y], i): Point => {
    const at = marks[i] as number;
    const much = shake * Math.min(1, long / 30);
    return [x + (sideways(at / 13) * 0.42 + sideways(at / 4 + 60) * 0.1) * much, y + (along(at / 12) * 0.42 + along(at / 3.6 + 60) * 0.1) * much];
  });
  const lefts: Point[] = [];
  const rights: Point[] = [];
  const reach = Math.min(0.42, (weight * 3.2) / long);
  shaken.forEach(([x, y], i) => {
    const [from, to] = [shaken[Math.max(0, i - 1)] as Point, shaken[Math.min(last, i + 1)] as Point];
    const run = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const [nx, ny] = [(to[1] - from[1]) / run, -(to[0] - from[0]) / run];
    const at = marks[i] as number;
    const share = at / long;
    // Outlines run clockwise, so their outside is on the left hand.
    const shade = nx * 0.62 + ny * 0.78;
    const press = (1 + shade * body + swell(at / 15) * 0.13) * mix(taper[0], 1, ramp(0, reach, share)) * mix(taper[1], 1, ramp(1, 1 - reach, share));
    const half = (weight / 2) * press;
    lefts.push([x + nx * half * (1 + rough(at / 1.7) * 0.07), y + ny * half * (1 + rough(at / 1.7) * 0.07)]);
    rights.push([x - nx * half * (1 + rough(at / 1.9 + 200) * 0.07), y - ny * half * (1 + rough(at / 1.9 + 200) * 0.07)]);
  });
  const cap = (at: number, way: 1 | -1): Point[] => {
    const [cx, cy] = shaken[at] as Point;
    const [lx, ly] = lefts[at] as Point;
    const [hx, hy] = [lx - cx, ly - cy];
    return [0.25, 0.5, 0.75].map((share): Point => {
      const turn = Math.PI * share;
      const [cos, sin] = [Math.cos(turn) * way, Math.sin(turn) * 0.8];
      return [cx + hx * cos - hy * sin * way, cy + hy * cos + hx * sin * way];
    });
  };
  return [...lefts, ...cap(last, 1), ...rights.reverse(), ...cap(0, -1)];
}

/** The contour of a shape in strokes from corner to corner. Round shapes close with a small overlap, as a hand does it. */
export function contour(of: Shape, feel: LineFeel = {}): Point[][] {
  const { weight = 2.6 } = feel;
  const isLoop = of.isClosed && of.runs.length === 1;
  return of.runs.map((run) => {
    if (isLoop) {
      const start = Math.floor(run.length * 0.62);
      const over = Math.max(2, Math.round(run.length * 0.035));
      const ring = [...run.slice(start), ...run.slice(1, start + over)];
      const count = ring.length;
      const drift = ring.map(([x, y], i): Point => {
        const late = Math.max(0, i - (count - over * 2)) / (over * 2);
        return [x - late * weight * 0.22, y - late * weight * 0.3];
      });
      return inkRibbon(drift, { taper: [0.45, 0.3], ...feel });
    }
    const [a, b] = [run[0] as Point, run[1] as Point];
    const [c, d] = [run[run.length - 2] as Point, run[run.length - 1] as Point];
    const push = weight * 0.22;
    const [start, end] = [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, Math.hypot(d[0] - c[0], d[1] - c[1]) || 1];
    // Strokes run a little past the corner, so corners come out heavy and never mitred.
    const longer: Point[] = [[a[0] + ((a[0] - b[0]) / start) * push, a[1] + ((a[1] - b[1]) / start) * push], ...run.slice(1, -1), [d[0] + ((d[0] - c[0]) / end) * push, d[1] + ((d[1] - c[1]) / end) * push]];
    return inkRibbon(longer, { taper: [0.86, 0.8], ...feel });
  });
}

/** Parallel strokes inside a shape. `reach` below 1 stops them short, as quick shading does. */
export function hatched(of: Shape, options: { angle?: number; gap?: number; weight?: number; reach?: number; seed?: Seed } = {}): Point[][] {
  const { angle = -45, gap = 4, weight = 1, reach = 1, seed = 1 } = options;
  const turn = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
  const luck = wander(seed, 71);
  const sides = of.line.map(([x, y]) => -x * dy + y * dx);
  const out: Point[][] = [];
  for (let lane = Math.min(...sides) + gap * 0.6, row = 0; lane < Math.max(...sides); lane += gap * (1 + luck(row) * 0.22), row++) {
    const cuts: number[] = [];
    of.line.forEach((from, i) => {
      const to = of.line[(i + 1) % of.line.length] as Point;
      const [a, b] = [-from[0] * dy + from[1] * dx - lane, -to[0] * dy + to[1] * dx - lane];
      if ((a < 0) === (b < 0)) return;
      const share = a / (a - b);
      cuts.push((from[0] + (to[0] - from[0]) * share) * dx + (from[1] + (to[1] - from[1]) * share) * dy);
    });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [from, until] = [cuts[i] as number, cuts[i + 1] as number];
      const to = from + (until - from) * Math.min(1, reach * (1 + luck(row * 3 + 40) * 0.3));
      if (to - from < weight * 1.5) continue;
      const place = (at: number): Point => [at * dx - lane * dy, at * dy + lane * dx];
      out.push(inkRibbon([place(from), place((from + to) / 2), place(to)], { weight, taper: [0.8, 0.15], body: 0, shake: 0.5, seed: seedOf(seed, row + i) }));
    }
  }
  return out;
}
