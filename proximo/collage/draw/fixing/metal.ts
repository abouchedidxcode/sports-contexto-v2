import { smoothPoints } from "../geometry";
import type { Point } from "../geometry";
import { between, clamp, ramp, seeded, wander, wander2 } from "../seed";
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

/** A staple pressed into the page: a bar with two bright shoulders and a small dent where each leg goes in. */
export function printStaple(options: FixingOptions, scale: number): Picture {
  const { unit = 1, seed = 1, metal = "steel", size = 1 } = options;
  const bar = printWire(staple(options), { radius: 0.95 * unit * Math.sqrt(size), metal, unit, seed, lift: 0.1, dives: true }, scale);
  const { width, height, data } = bar;
  for (const end of [-1, 1]) for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [u, v] = [(bar.x + (x + 0.5) / scale) / unit - end * 10.7 * size, (bar.y + (y + 0.5) / scale) / unit];
    const own = (data[i * 4 + 3] as number) / 255;
    const dent = Math.exp(-(u * u + (v - 0.3) * (v - 0.3)) / 1.8) * 0.34 * (1 - own);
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
    back: place([[-0.35, 11.6], [-0.4, 20], ...bend(4.4, 29, 4.8, Math.PI, 0), [9, 18], [8.85, 6], ...top.slice(0, 8)]),
    edge: 5.2 * size * unit,
  };
}

/** One half of a paper clip. */
export const printClip = (part: readonly Point[], options: FixingOptions, scale: number, lift = 0.35): Picture =>
  printWire(part, { radius: 0.78 * (options.unit ?? 1) * Math.sqrt(options.size ?? 1), metal: options.metal ?? "steel", unit: options.unit ?? 1, seed: options.seed ?? 1, lift }, scale);

/** A drawing pin from above, 0,0 in its middle: a low dull dome with a thin rim, scratched by many thumbs. 5.4 CSS pixels in radius. */
export function printPin(options: FixingOptions, scale: number): Picture {
  const { unit = 1, seed = 1, metal = "brass", size = 1 } = options;
  const radius = 5.4 * size;
  const lift = 0.45;
  const view = viewOf({ x: -radius * unit, y: -radius * unit, width: radius * 2 * unit, height: radius * 2 * unit }, scale, shadowRoom(lift, unit));
  const { width, height } = view;
  const colour = rgbOf(metalOf(metal));
  const isBare = metal === "steel" || metal === "brass";
  const [wobble, haze] = [wander(seed, 642), wander2(seed, 645)];
  const random = seeded(seed, 643);
  const grit = seeded(seed, 646);
  const scars = Array.from({ length: 9 }, () => ({ x: between(random, -4, 4) * size, y: between(random, -4, 4) * size, turn: between(random, 0, Math.PI), long: between(random, 0.6, 2.6) * size, deep: between(random, -0.09, 0.07) }));
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [u, v] = [(view.x + (x + 0.5) / scale) / unit, (view.y + (y + 0.5) / scale) / unit];
    const from = Math.hypot(u, v);
    const reach = radius * (1 + wobble(Math.atan2(v, u) * 1.3 + 9) * 0.012);
    const cover = clamp((reach - from) * scale * unit + 0.5, 0, 1);
    if (cover <= 0) continue;
    const out = from / reach;
    // A dome: nearly flat in the middle, turning away faster and faster towards the rim.
    const lean = 0.16 * out + 0.62 * out ** 4;
    const [nx, ny] = [(u / (from || 1)) * lean, (v / (from || 1)) * lean];
    const nz = Math.sqrt(1 - nx * nx - ny * ny);
    const facing = nx * -0.5 + ny * -0.6 + nz * 0.62;
    let light = isBare ? 0.24 + Math.max(0, facing) * 0.78 : 0.4 + Math.max(0, facing) * 0.86;
    // The lamp in the dull metal, the dark of the room on the other side, and the page shining back from below.
    light += Math.exp(-((nx + 0.16) ** 2 + (ny + 0.2) ** 2) / 0.02) * (isBare ? 0.2 : 0.1);
    light -= Math.exp(-((nx - 0.2) ** 2 + (ny - 0.25) ** 2) / 0.05) * (isBare ? 0.16 : 0.06);
    light += ramp(0.86, 0.95, out) * ramp(0.1, 0.5, nx * 0.62 + ny * 0.78) * (isBare ? 0.24 : 0.08) - ramp(0.93, 1, out) * 0.2;
    light += haze(u * 0.8, v * 0.8) * 0.03 + (grit() - 0.5) * 0.05;
    for (const { x: atX, y: atY, turn, long, deep } of scars) {
      const [du, dv] = [u - atX, v - atY];
      const [run, off] = [du * Math.cos(turn) + dv * Math.sin(turn), dv * Math.cos(turn) - du * Math.sin(turn)];
      if (Math.abs(run) < long) light += Math.exp(-(off * off) / 0.02) * deep * (1 - Math.abs(run) / long);
    }
    for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = Math.min(240, (colour[channel] as number) * light);
    data[i * 4 + 3] = cover * 255;
  }
  return withShadow({ ...view, data }, lift, unit, 0.95);
}
