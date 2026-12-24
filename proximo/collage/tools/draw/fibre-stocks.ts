import { seeded } from "../../draw/seed";
import { clouds, Field, layFibres, relight } from "./field";

/** A finished stock: relief and tone around 0, plus the picture for the interface in print values. */
export interface Baked { height: Field; tone: Field; colour?: { r: Field; g: Field; b: Field } }

const hex = (colour: string): [number, number, number] => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255) as [number, number, number];

/** Paper colour times light. `warm` moves dark parts towards brown, as in real pulp. */
function paint(paper: string, light: Field, warm: number): NonNullable<Baked["colour"]> {
  const [red, green, blue] = hex(paper);
  const mean = light.mean();
  const channel = (value: number, lean: number): Field => light.copy().map((amount) => Math.max(0, Math.min(1, value * (1 + (amount - mean) * (1 + lean * warm)))));
  return { r: channel(red, -0.12), g: channel(green, 0), b: channel(blue, 0.3) };
}

interface Pulp { seed: string; size: number; layers: number; long: [number, number]; wide: [number, number]; relief: number; press: number; flock: number; order: number; toneSpread: number }

/** Paper from the vat: fibres in loose flocks, felted, then pressed flat. Made at twice the size and brought down. */
function pulp(spec: Pulp): { height: Field; tone: Field; random: () => number } {
  const random = seeded(spec.seed);
  const size = spec.size * 2;
  const height = new Field(size);
  const tone = new Field(size);
  const flock = clouds(size, 7, 4, random).normal().map((value) => Math.max(0.4, Math.min(1, 0.72 + value * spec.flock)));
  const area = ((spec.long[0] + spec.long[1]) / 2) * ((spec.wide[0] + spec.wide[1]) / 2) * 4;
  layFibres(height, tone, Math.round((size * size * spec.layers) / area / 0.6), {
    length: [spec.long[0] * 2, spec.long[1] * 2], width: [spec.wide[0] * 2, spec.wide[1] * 2], thick: [0.5, 1.15], curl: 1.5, grain: 0.12, order: spec.order,
    tone: () => (random() - 0.5) * 2 * spec.toneSpread,
  }, random, flock);
  // Pressing takes the tops off and leaves the hollows.
  const flat = height.blur(size / 60);
  height.map((value, i) => { const up = value - (flat.data[i] as number); return up > 0 ? up / (1 + up * spec.press) : up; });
  return { height: height.half(), tone: tone.half(), random };
}

export function cream(size: number): Baked {
  const { height, tone, random } = pulp({ seed: "cream stock", size, layers: 7, long: [16, 52], wide: [0.8, 1.7], relief: 1, press: 0.9, flock: 0.2, order: 0.35, toneSpread: 0.5 });
  const cloud = clouds(size, 5, 4, random).normal();
  const lit = relight(height);
  const light = new Field(size).map((_, i) => 1 + (lit.data[i] as number) * 0.024 + (tone.data[i] as number) * 0.012 + (cloud.data[i] as number) * 0.006);
  return { height, tone: light, colour: paint("#f4e9d0", light, 1) };
}

export function black(size: number): Baked {
  const { height, tone, random } = pulp({ seed: "black sugar paper", size, layers: 6, long: [12, 40], wide: [1.1, 2.4], relief: 1, press: 0.35, flock: 0.3, order: 0.2, toneSpread: 1 });
  // A few pale fibres always end up in the black vat.
  const lint = new Field(size);
  const over = height.copy();
  layFibres(over, lint, Math.round((size * size) / 5200), { length: [5, 22], width: [0.7, 1.2], thick: [1.6, 2.4], curl: 3.2, grain: 0, order: 0, tone: () => 0.5 + random() * 1.6 }, random);
  const cloud = clouds(size, 5, 5, random).normal();
  const lit = relight(height);
  const light = new Field(size).map((_, i) => 1 + (lit.data[i] as number) * 0.13 + (tone.data[i] as number) * 0.05 + (lint.data[i] as number) * 0.8 + (cloud.data[i] as number) * 0.05);
  return { height, tone: light, colour: paint("#1b1917", light, 0.3) };
}

export function news(size: number): Baked {
  const { height, tone, random } = pulp({ seed: "newsprint", size, layers: 5, long: [14, 60], wide: [0.9, 2], relief: 1, press: 0.6, flock: 0.34, order: 0.5, toneSpread: 1 });
  const speck = new Field(size);
  layFibres(height.copy(), speck, Math.round((size * size) / 2600), { length: [2, 16], width: [0.6, 1.3], thick: [1.4, 2.2], curl: 1.6, grain: 0.1, order: 0.4, tone: () => -(0.4 + random() * 1.5) }, random);
  const cloud = clouds(size, 4, 5, random).normal();
  const lit = relight(height);
  const light = new Field(size).map((_, i) => 1 + (lit.data[i] as number) * 0.03 + (tone.data[i] as number) * 0.026 + (speck.data[i] as number) * 0.13 + (cloud.data[i] as number) * 0.018);
  return { height, tone: light, colour: paint("#ddd0b4", light, 1.4) };
}

export function kraft(size: number): Baked {
  const { height, tone, random } = pulp({ seed: "kraft card", size, layers: 5, long: [24, 90], wide: [0.9, 2.1], relief: 1, press: 0.5, flock: 0.3, order: 0.62, toneSpread: 1 });
  const speck = new Field(size);
  layFibres(height.copy(), speck, Math.round((size * size) / 1500), { length: [6, 34], width: [0.7, 1.5], thick: [1.4, 2.2], curl: 1.2, grain: 0.1, order: 0.55, tone: () => (random() < 0.45 ? 1 : -1) * (0.3 + random()) }, random);
  const cloud = clouds(size, 4, 5, random).normal();
  const lit = relight(height);
  const light = new Field(size).map((_, i) => 1 + (lit.data[i] as number) * 0.034 + (tone.data[i] as number) * 0.05 + (speck.data[i] as number) * 0.14 + (cloud.data[i] as number) * 0.022);
  return { height, tone: light, colour: paint("#b98b58", light, 1.2) };
}

/** Poster paper without its colour: middle grey, for `background-blend-mode: hard-light` over any spot colour. */
export function poster(size: number): Baked {
  const { height, tone, random } = pulp({ seed: "poster paper", size, layers: 6, long: [12, 44], wide: [0.9, 1.9], relief: 1, press: 0.7, flock: 0.26, order: 0.3, toneSpread: 1 });
  const bare = new Field(size);
  layFibres(height.copy(), bare, Math.round((size * size) / 2400), { length: [1.5, 9], width: [0.6, 1.4], thick: [1.6, 2.4], curl: 2, grain: 0, order: 0, tone: () => 0.3 + random() * 1.3 }, random);
  const cloud = clouds(size, 4, 5, random).normal();
  const lit = relight(height);
  const light = new Field(size).map((_, i) => 1 + (lit.data[i] as number) * 0.034 + (tone.data[i] as number) * 0.02 + (bare.data[i] as number) * 0.1 + (cloud.data[i] as number) * 0.022);
  return { height, tone: light, colour: paint("#808080", light, 0) };
}
