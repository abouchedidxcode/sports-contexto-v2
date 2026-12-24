import { smoothPoints } from "../geometry";
import type { Point } from "../geometry";
import { between, clamp, ramp, seeded, wander } from "../seed";
import type { Seed } from "../seed";
import { rgbOf, shadowRoom, withShadow } from "../raster/picture";
import type { Picture } from "../raster/picture";
import { viewOf } from "../raster/plane";
import { metalOf, printWire } from "./wire";
import type { Metal } from "./wire";

export interface FixingOptions {
  /** Length of one CSS pixel in your units. */
  unit?: number;
  seed?: Seed;
  metal?: Metal;
  /** Real size is 1. */
  size?: number;
}

/** The bar of a staple, lying along x, 0,0 in its middle. Never quite straight. */
export function staple(options: FixingOptions = {}): Point[] {
  const { unit = 1, seed = 1, size = 1 } = options;
  const random = seeded(seed, 621);
  const half = 10.5 * size * unit;
  const bow = between(random, -0.45, 0.45) * unit;
  return smoothPoints([[-half, 0], [-half * 0.5, bow * 0.7], [0, bow], [half * 0.5, bow * 0.6], [half, between(random, -0.3, 0.3) * unit]], 6);
}

/** A staple pressed into the page: a bar with two bright shoulders and a dent where each leg goes in. */
export function printStaple(options: FixingOptions, scale: number): Picture {
  const { unit = 1, seed = 1, metal = "steel", size = 1 } = options;
  const bar = printWire(staple(options), { radius: 1.18 * unit * Math.sqrt(size), metal, unit, seed, lift: 0.22, dives: true }, scale);
  const { width, height, data } = bar;
  for (const end of [-1, 1]) for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [u, v] = [(bar.x + (x + 0.5) / scale) / unit - end * 10.7 * size, (bar.y + (y + 0.5) / scale) / unit];
    const own = (data[i * 4 + 3] as number) / 255;
    const dent = Math.exp(-(u * u + (v - 0.5) * (v - 0.5)) / 2.6) * 0.5 * (1 - own);
    if (dent < 0.01) continue;
    const total = own + dent;
    for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = ((data[i * 4 + channel] as number) * own + 18 * dent) / total;
    data[i * 4 + 3] = total * 255;
  }
  return bar;
}

const bend = (cx: number, cy: number, radius: number, from: number, to: number): Point[] =>
  Array.from({ length: 13 }, (_, i): Point => { const turn = from + ((to - from) * i) / 12; return [cx + Math.cos(turn) * radius, cy + Math.sin(turn) * radius]; });

export interface Clip {
  /** The loop in front of the page. */
  readonly front: readonly Point[];
  /** The loop behind it: draw this first, then the page, then `front`. */
  readonly back: readonly Point[];
  /** Where the edge of the page belongs, down from the top of the clip. */
  readonly edge: number;
}

/** A paper clip standing upright, 0,0 at its upper left. 10 by 34 CSS pixels in real size. */
export function clip(options: FixingOptions = {}): Clip {
  const { unit = 1, seed = 1, size = 1 } = options;
  const random = seeded(seed, 631);
  const slack = between(random, -0.35, 0.35);
  const place = (points: readonly Point[]): Point[] => points.map(([x, y]): Point => [(x + (y / 34) * slack) * size * unit, y * size * unit]);
  const top = bend(4.9, 4, 3.9, -Math.PI * 0.03, -Math.PI);
  return {
    front: place([...top.slice(6), [1, 14], [1.05, 22.4], ...bend(4.05, 23, 3, Math.PI, 0), [7.05, 15], [7.1, 9.4 + slack]]),
    back: place([[-0.35, 11.6], [-0.4, 20], ...bend(4.4, 29, 4.8, Math.PI, 0), [9, 18], [8.85, 6], ...top.slice(0, 7)]),
    edge: 5.2 * size * unit,
  };
}

/** One half of a paper clip. */
export const printClip = (part: readonly Point[], options: FixingOptions, scale: number, lift = 0.35): Picture =>
  printWire(part, { radius: 0.78 * (options.unit ?? 1) * Math.sqrt(options.size ?? 1), metal: options.metal ?? "steel", unit: options.unit ?? 1, seed: options.seed ?? 1, lift }, scale);

/** A drawing pin from above, 0,0 in its middle: a flat dull cap with a rolled edge. 6 CSS pixels in radius. */
export function printPin(options: FixingOptions, scale: number): Picture {
  const { unit = 1, seed = 1, metal = "brass", size = 1 } = options;
  const radius = 6 * size;
  const view = viewOf({ x: -radius * unit, y: -radius * unit, width: radius * 2 * unit, height: radius * 2 * unit }, scale, shadowRoom(0.75, unit));
  const { width, height } = view;
  const colour = rgbOf(metalOf(metal));
  const [rings, wobble] = [wander(seed, 641), wander(seed, 642)];
  const random = seeded(seed, 643);
  const dent: Point = [between(random, -2, 2) * size, between(random, -2, 2) * size];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [u, v] = [(view.x + (x + 0.5) / scale) / unit, (view.y + (y + 0.5) / scale) / unit];
    const from = Math.hypot(u, v);
    const turn = Math.atan2(v, u);
    const reach = radius * (1 + wobble(turn * 1.3 + 9) * 0.008);
    const cover = clamp((reach - from) * scale * unit + 0.5, 0, 1);
    if (cover <= 0) continue;
    const out = from / reach;
    // Flat in the middle, rolled over at the edge: only there does the light change.
    const slope = ramp(0.7, 1, out) * 0.95 - ramp(0.6, 0.72, out) * ramp(0.84, 0.72, out) * 0.35;
    const facing = (-u * 0.62 - v * 0.78) / (from || 1);
    let light = 0.86 + facing * slope * 0.42;
    // Brushed on a lathe: rings, and a sheen that follows them in two dull fans.
    light += rings(from * 3.4) * 0.03 + rings(from * 9 + 70) * 0.025 + Math.cos(2 * (turn - 0.9)) * 0.055 * ramp(0.05, 0.4, out) * ramp(0.95, 0.7, out);
    light -= Math.exp(-((u - dent[0]) ** 2 + (v - dent[1]) ** 2) / 1.6) * 0.05 + ramp(0.93, 1, out) * 0.2;
    light += (random() - 0.5) * 0.035;
    for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = Math.min(238, (colour[channel] as number) * light * 1.12);
    data[i * 4 + 3] = cover * 255;
  }
  return withShadow({ ...view, data }, 0.75, unit, 1.2);
}
