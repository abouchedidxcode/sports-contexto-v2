import { boundsOf, smoothPoints } from "../geometry";
import type { Point } from "../geometry";
import { between, mix, seeded } from "../seed";
import type { Random } from "../seed";
import { drawInk } from "./ink";
import type { InkDrawing, InkOptions, Movement } from "./ink";

/** Marks a hand makes with a marker. Each starts at 0,0 (upper left) and fills the size you give, tails may stick out a little. */

const chance = (options: InkOptions, salt: number): Random => seeded(options.seed ?? 1, salt);
const move = (points: Point[], sharp = false): Movement => ({ points, sharp });

/** A line under a word. `passes` 2 goes there and back, 3 is somebody who means it. */
export function underline(width: number, options: InkOptions & { passes?: number } = {}): InkDrawing {
  const random = chance(options, 61);
  const { passes = 1 } = options;
  const gap = (options.width ?? 6) * 1.35;
  const movements = Array.from({ length: passes }, (_, i): Movement => {
    const back = i % 2 === 1;
    const [x0, x1] = [width * between(random, 0, 0.05), width * between(random, 0.94, 1)];
    const y = i * gap;
    const sag = between(random, -0.018, 0.024) * width;
    const tilt = between(random, -0.012, 0.022) * width;
    const points: Point[] = [[x0, y + tilt], [width * 0.33, y + sag + tilt * 0.6], [width * 0.68, y + sag * 0.8 + tilt * 0.3], [x1, y - tilt * 0.2]];
    return move(back ? points.reverse() : points);
  });
  return drawInk(movements, options);
}

/** A loop around something of this size. It overshoots its own start, as a quick circle does. */
export function circled(width: number, height: number, options: InkOptions & { turns?: number } = {}): InkDrawing {
  const random = chance(options, 62);
  const { turns = 1 } = options;
  const start = between(random, -2.5, -2.05);
  const sweep = Math.PI * 2 * turns + between(random, 0.45, 0.85);
  const steps = Math.round(14 * turns) + 3;
  const [wobble, tilt] = [between(random, 0.02, 0.05), between(random, -0.05, 0.05)];
  const points = Array.from({ length: steps + 1 }, (_, i): Point => {
    const share = i / steps;
    const angle = start - sweep * share;
    const grow = 0.93 + share * 0.11 + Math.sin(angle * 2 + 1) * wobble;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const square = 0.86;
    const x = Math.sign(cos) * Math.abs(cos) ** square * grow;
    const y = Math.sign(sin) * Math.abs(sin) ** square * grow;
    return [width / 2 + (x * width) / 2 - y * tilt * height, height / 2 + (y * height) / 2 + x * tilt * height];
  });
  return drawInk([move(points)], options);
}

/** A tick in one go. The long arm leaves the box a little, on purpose, and its last bit runs dry. */
export function tick(size: number, options: InkOptions = {}): InkDrawing {
  const random = chance(options, 63);
  const low: Point = [size * between(random, 0.34, 0.41), size * between(random, 0.9, 0.98)];
  const [bend, end] = [between(random, -0.03, 0.03), between(random, -0.08, 0.02)];
  return drawInk([move([[size * between(random, 0.02, 0.07), size * between(random, 0.5, 0.58)], low, [size * (0.68 + bend), size * (0.42 - bend)], [size * 1.02, size * end]], true)], { dry: 0.52, shake: 0.6, ...options });
}

/** Two crossing strokes. */
export function cross(width: number, height = width, options: InkOptions = {}): InkDrawing {
  const random = chance(options, 64);
  const j = (): number => between(random, -0.04, 0.04);
  return drawInk([
    move([[width * j(), height * (0.03 + j())], [width * (0.48 + j()), height * (0.46 + j())], [width * (1 + j()), height * (0.98 + j())]]),
    move([[width * (0.97 + j()), height * j()], [width * (0.52 + j()), height * (0.5 + j())], [width * (0.02 + j()), height * (1 + j())]]),
  ], options);
}

/** A word struck out in one movement, back and forth. */
export function crossOut(width: number, height: number, options: InkOptions & { passes?: number } = {}): InkDrawing {
  const random = chance(options, 65);
  const { passes = 4 } = options;
  const points = Array.from({ length: passes + 1 }, (_, i): Point => [
    i % 2 === 0 ? width * between(random, -0.03, 0.05) : width * between(random, 0.95, 1.03),
    height * (0.18 + (0.64 * i) / passes + between(random, -0.09, 0.09)),
  ]);
  return drawInk([move(points, true)], options);
}

/** An arrow from one point to another. `bend` curves the shaft: 0 straight, 0.3 a lively swing, negative to the other side. */
export function arrow(from: Point, to: Point, options: InkOptions & { bend?: number; head?: number } = {}): InkDrawing {
  const random = chance(options, 66);
  const { bend = 0.18 } = options;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  const head = options.head ?? Math.min(long * 0.42, (options.width ?? 6) * 4.4);
  const shaft: Point[] = [0, 0.3, 0.68, 1].map((share) => {
    const swing = bend * 4 * share * (1 - share) + between(random, -0.012, 0.012);
    return [from[0] + dx * share + dy * swing, from[1] + dy * share - dx * swing];
  });
  const [bx, by] = shaft[2] as Point;
  const heading = Math.atan2(to[1] - by, to[0] - bx);
  const wing = (side: number): Point => {
    const angle = heading + Math.PI + side * between(random, 0.5, 0.68);
    return [to[0] + Math.cos(angle) * head, to[1] + Math.sin(angle) * head];
  };
  return drawInk([move(shaft), move([wing(1), to, wing(-1)], true)], options);
}

/** The lively mark of the pictures: strokes that all lean the same way, every one longer than the last, then a foot and a flick back. */
export function zigzag(width: number, height: number, options: InkOptions & { peaks?: number } = {}): InkDrawing {
  const random = chance(options, 67);
  const { peaks = 4 } = options;
  const jog = (much: number): number => between(random, -much, much);
  const points: Point[] = [[0, height * (0.44 + jog(0.05))]];
  for (let i = 0; i < peaks; i++) {
    const share = peaks === 1 ? 1 : i / (peaks - 1);
    const late = i === peaks - 1;
    const top: Point = [width * (0.12 + 0.84 * share ** 1.15 + jog(0.02)), height * ((i % 2 ? 0.12 : 0.03) * (1 - share) + share * 0.1 + jog(0.03))];
    const lean = width * (0.03 + 0.36 * share + jog(0.02));
    points.push(top, late ? [top[0] - lean * 1.15, height * (0.86 + jog(0.02))] : [top[0] - lean + width * 0.1, height * (0.32 + 0.4 * share + jog(0.03))]);
  }
  points.push([width * (0.98 + jog(0.02)), height * (0.87 + jog(0.03))], [width * (0.78 + jog(0.04)), height]);
  return drawInk([move(points, true)], options);
}

/** Shading or worry: long strokes to and fro that wander off, wide round turns on one side, tight ones on the other. They run `right` or `down`, whichever way the box is longer. */
export function scribble(width: number, height: number, options: InkOptions & { passes?: number; way?: "right" | "down" } = {}): InkDrawing {
  const random = chance(options, 68);
  const { passes = 3, way = height > width * 1.1 ? "down" : "right" } = options;
  const isRight = way === "right";
  const step = 1 / passes;
  const points: Point[] = [];
  // The hand turns around the elbow while it moves on: flat strokes first, steep ones later.
  const put = (at: number, reach: number): void => {
    const [angle, long] = isRight ? [0.36 + 0.66 * at, 0.5 - 0.1 * at] : [Math.PI - 0.06, 0.5 + 0.1 * at];
    points.push([(isRight ? at : at * -0.08) + Math.cos(angle) * long * reach, (isRight ? at * 0.5 : at) - Math.sin(angle) * long * reach]);
  };
  // It starts with a short hook, open on the side of the next stroke.
  put(step * between(random, 0.12, 0.3), between(random, -0.3, 0.05));
  put(step * -0.06, -0.62);
  put(step * -0.2, -0.6);
  for (let i = 0; i < passes; i++) {
    const at = (i + between(random, -0.08, 0.12)) * step;
    const [far, near] = [between(random, 0.72, 1), -between(random, 0.66, 1)];
    const open = step * between(random, 0.44, 0.72);
    put(at, far * 0.78);
    put(at + open * 0.42, far * 1.04);
    put(at + open, far * 0.7);
    put(at + step * between(random, 0.2, 0.62), near * 0.94);
    put(at + step * between(random, 0.42, 0.7), near);
  }
  put(1 + step * between(random, 0, 0.3), between(random, 0.1, 0.7));
  // Whatever the hand did, it did it in this box.
  const box = boundsOf(smoothPoints(points, 6));
  return drawInk([move(points.map(([x, y]): Point => [((x - box.x) / box.width) * width, ((y - box.y) / box.height) * height]))], { nib: "crayon", ...options });
}

/** Lines of something fast, longest in the middle. They run to the right from 0,0, turn them as you need. */
export function speedLines(length: number, spread: number, options: InkOptions & { count?: number; bend?: number } = {}): InkDrawing {
  const random = chance(options, 69);
  const { count = 5, bend = 0.08 } = options;
  const movements = Array.from({ length: count }, (_, i): Movement => {
    const lane = count === 1 ? 0.5 : i / (count - 1);
    const centre = 1 - Math.abs(lane - 0.5) * 1.1;
    const from = length * between(random, 0, 0.16) * (1.4 - centre);
    const to = length * (0.42 + 0.58 * centre) * between(random, 0.82, 1);
    const y = lane * spread + between(random, -0.04, 0.04) * spread;
    const fan = (lane - 0.5) * spread * 0.24;
    return move([[from, y], [mix(from, to, 0.35), y + bend * length * 0.12 + fan * 0.3], [mix(from, to, 0.7), y + bend * length * 0.42 + fan * 0.65], [to, y + bend * length + fan]]);
  });
  return drawInk(movements, { nib: "crayon", width: 2.2, ...options });
}

/** Any line you like, drawn by the same hand. Several lines are drawn one after the other. */
export const freehand = (lines: readonly (readonly Point[])[], options: InkOptions = {}): InkDrawing => drawInk(lines.map((points) => ({ points })), options);
