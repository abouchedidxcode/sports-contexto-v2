import { boundsOf } from "../geometry";
import type { Point } from "../geometry";
import { clamp, mix } from "../seed";

/**
 * The dot screen of an offset press. Light tones are round dots, middle tones meet in a chequerboard, dark tones leave round holes.
 * `across` and `down` count dots. Above the threshold of a tone there is ink.
 */
export const dotHill = (across: number, down: number): number => 0.5 + 0.25 * (Math.cos(across * Math.PI * 2) + Math.cos(down * Math.PI * 2));

let table: Float32Array | null = null;

/** The height at which `dotHill` has to be cut so that a share `tone` of the paper is covered. */
export function dotThreshold(tone: number): number {
  if (!table) {
    const side = 96;
    const hills = new Float32Array(side * side);
    for (let i = 0; i < hills.length; i++) hills[i] = dotHill(((i % side) + 0.5) / side, (Math.floor(i / side) + 0.5) / side);
    hills.sort();
    table = Float32Array.from({ length: 257 }, (_, i) => hills[Math.min(hills.length - 1, Math.round((1 - i / 256) * (hills.length - 1)))] as number);
    table[0] = 1.02;
    table[256] = -0.02;
  }
  const at = clamp(tone, 0, 1) * 256;
  const low = Math.min(255, Math.floor(at));
  return mix(table[low] as number, table[low + 1] as number, at - low);
}

export interface ScreenLook {
  /** From one dot to the next, in CSS pixels. Default 2.4. */
  pitch?: number;
  /** Degrees. Default 45. */
  angle?: number;
}

/** Ink at one place, 0 to 1. `x`, `y` in CSS pixels, `sharp` is pixels per CSS pixel. */
export function dotAt(x: number, y: number, tone: number, look: { pitch: number; cos: number; sin: number }, sharp: number): number {
  if (tone <= 0.004) return 0;
  const across = (x * look.cos + y * look.sin) / look.pitch;
  const down = (y * look.cos - x * look.sin) / look.pitch;
  const [a, b] = [across * Math.PI * 2, down * Math.PI * 2];
  const hill = 0.5 + 0.25 * (Math.cos(a) + Math.cos(b));
  const steep = Math.max(0.12, Math.hypot(Math.sin(a), Math.sin(b))) * ((Math.PI * 0.5) / (look.pitch * sharp));
  return clamp((hill - dotThreshold(tone)) / steep + 0.5, 0, 1);
}

/** Is the point inside a closed outline? Rule nonzero. */
export function isInside(points: readonly Point[], x: number, y: number): boolean {
  let wind = 0;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i] as Point;
    const [bx, by] = points[(i + 1) % points.length] as Point;
    if (ay <= y === by <= y) continue;
    if (((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * (by > ay ? 1 : -1) > 0) wind += by > ay ? 1 : -1;
  }
  return wind !== 0;
}

export interface DotTone { readonly from: Point; readonly to: Point; readonly low: number; readonly high: number }

/** The tone at a place, growing in a straight line from one point to another. */
export function toneAt({ from, to, low, high }: DotTone, x: number, y: number): number {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return mix(low, high, clamp(((x - from[0]) * dx + (y - from[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1));
}

/** Dots as vector paths, gathered by size: stroke each `path` with round caps and its `width`. Small enough for a data URL. */
export function dotPaths(shapes: readonly (readonly Point[])[], tone: DotTone | ((x: number, y: number) => number), look: ScreenLook = {}): { width: number; path: string }[] {
  const { pitch = 2.4, angle = 45 } = look;
  const turn = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const read = typeof tone === "function" ? tone : (x: number, y: number): number => toneAt(tone, x, y);
  const steps = 7;
  const groups = Array.from({ length: steps + 1 }, () => ({ at: [0, 0] as [number, number], text: "" }));
  const box = boundsOf(...shapes);
  const corners: Point[] = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]];
  const [us, vs] = [corners.map(([x, y]) => x * cos + y * sin), corners.map(([x, y]) => y * cos - x * sin)];
  for (let v = Math.floor(Math.min(...vs) / pitch); v <= Math.max(...vs) / pitch; v++) for (let u = Math.floor(Math.min(...us) / pitch); u <= Math.max(...us) / pitch; u++) {
    const [x, y] = [(u * cos - v * sin) * pitch, (u * sin + v * cos) * pitch];
    if (!shapes.some((points) => isInside(points, x, y))) continue;
    const size = Math.round((Math.sqrt(clamp(read(x, y), 0, 1) / 0.5) * steps) / 1.12);
    const group = groups[Math.min(steps, size)];
    if (size <= 0 || !group) continue;
    const [px, py] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    const [dx, dy] = [Math.round((px - group.at[0]) * 10) / 10, Math.round((py - group.at[1]) * 10) / 10];
    group.text += `m${dx}${dy < 0 ? "" : " "}${dy}h0`;
    group.at = [px, py];
  }
  // At a tone of one half the dots touch each other.
  return groups.flatMap(({ text }, i) => (text ? [{ width: Math.round((i / steps) * 1.12 * pitch * Math.sqrt(0.5 / Math.PI) * 2 * 100) / 100, path: `M0 0${text}` }] : []));
}
