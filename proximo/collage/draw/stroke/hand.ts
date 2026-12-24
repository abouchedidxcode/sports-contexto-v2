import type { Point } from "../geometry";
import { between, seeded } from "../seed";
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

/** A tick. The long arm leaves the box a little, on purpose. */
export function tick(size: number, options: InkOptions = {}): InkDrawing {
  const random = chance(options, 63);
  const low: Point = [size * between(random, 0.3, 0.37), size * between(random, 0.9, 0.98)];
  const first: Point[] = [[size * 0.02, size * between(random, 0.5, 0.58)], [size * 0.17, size * 0.72], low];
  const second: Point[] = [low, [size * 0.55, size * 0.52], [size * 0.8, size * 0.2], [size * 1.04, size * between(random, -0.1, -0.02)]];
  return drawInk([move(first), move(second)], { nib: "brush", dry: 0.35, ...options });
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

/** The lively up-and-down scribble of the pictures: peaks that lean and grow, a long slide down to the right and a flick back. */
export function zigzag(width: number, height: number, options: InkOptions & { peaks?: number } = {}): InkDrawing {
  const random = chance(options, 67);
  const { peaks = 3 } = options;
  const jog = (much: number): number => between(random, -much, much);
  const points: Point[] = [[0, height * (0.52 + jog(0.04))]];
  for (let i = 0; i < peaks; i++) {
    const share = peaks === 1 ? 1 : i / (peaks - 1);
    const late = i === peaks - 1;
    points.push([width * (0.14 + 0.8 * share ** 1.35 + jog(0.02)), height * (0.12 * (1 - share) + (late ? 0.14 : 0.02) + jog(0.03))]);
    points.push(late
      ? [width * (0.56 + jog(0.03)), height * (0.84 + jog(0.02))]
      : [width * (0.13 + 0.62 * share ** 1.2 + 0.16 * (1 - share) + jog(0.02)), height * (0.44 + 0.3 * share + jog(0.03))]);
  }
  points.push([width * (0.97 + jog(0.02)), height * (0.86 + jog(0.02))], [width * (0.74 + jog(0.04)), height * 0.97]);
  return drawInk([move(points, true)], options);
}

/** Shading or worry: loops that lean, as long as the hand has time. */
export function scribble(width: number, height: number, options: InkOptions & { passes?: number } = {}): InkDrawing {
  const random = chance(options, 68);
  const { passes = 5 } = options;
  const points: Point[] = [];
  for (let i = 0; i <= passes * 2; i++) {
    const share = i / (passes * 2);
    const up = i % 2 === 0;
    const swell = 0.62 + 0.38 * Math.sin(Math.PI * (0.15 + share * 0.8));
    const lean = width * 0.2;
    points.push([
      width * 0.1 + (width * 0.74) * share + (up ? lean : -lean * 0.55) + between(random, -0.03, 0.03) * width,
      height * (0.5 + (up ? -0.5 : 0.5) * swell * between(random, 0.82, 1)),
    ]);
  }
  return drawInk([move(points)], options);
}

/** Lines of something fast, thickest near the thing itself. They run to the right from 0,0, turn them as you need. */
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
    return move([[from, y], [mix3(from, to, 0.35), y + bend * length * 0.12 + fan * 0.3], [mix3(from, to, 0.7), y + bend * length * 0.42 + fan * 0.65], [to, y + bend * length + fan]]);
  });
  return drawInk(movements, { nib: "pen", width: 2.4, ...options });
}
const mix3 = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Any line you like, drawn by the same hand. Several lines are drawn one after the other. */
export const freehand = (lines: readonly (readonly Point[])[], options: InkOptions = {}): InkDrawing => drawInk(lines.map((points) => ({ points })), options);
