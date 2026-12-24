import { seeded } from "../../draw/seed";
import type { Random } from "../../draw/seed";
import { clouds, Field, layFibres, relight } from "./field";
import type { FibreSpec } from "./field";

/** A finished stock. `light` is the sheet as a camera sees it, around 1. `tone` is the same without the side light, `height` is the relief. */
export interface Baked { height: Field; tone: Field; light: Field; colour: { r: Field; g: Field; b: Field } }

export interface PulpSpec {
  seed: string;
  /** Pixels per side of the finished tile. */
  size: number;
  /** Fibres lying on top of each other at any point. */
  layers: number;
  long: readonly [number, number];
  wide: readonly [number, number];
  /** How hard the sheet was pressed: 0 felt, 2 magazine cover. */
  press: number;
  /** How uneven the pulp lies, 0 to 0.5. */
  flock: number;
  /** Share of fibres that follow the direction of the machine. */
  order: number;
  /** Strength of the tooth the felt pressed into the sheet, against the fibres. */
  tooth: number;
}

export interface Pulp { height: Field; tone: Field; random: Random }

/** Paper from the vat: fibres in loose flocks, felted, pressed on felt. Made at twice the size and brought down. */
export function pulpOf(spec: PulpSpec): Pulp {
  const random = seeded(spec.seed);
  const size = spec.size * 2;
  const height = new Field(size);
  const tone = new Field(size);
  const flock = clouds(size, 9, 4, random).normal().map((value) => Math.max(0.35, Math.min(1, 0.75 + value * spec.flock)));
  const area = (spec.long[0] + spec.long[1]) * 0.94 * (spec.wide[0] + spec.wide[1]);
  layFibres(height, tone, Math.round((size * size * spec.layers) / area / 0.75), {
    length: [spec.long[0] * 2, spec.long[1] * 2], width: [spec.wide[0] * 2, spec.wide[1] * 2], thick: [0.45, 1.2], curl: 1.7, grain: 0.1, order: spec.order,
    tone: () => random() * 2 - 1,
  }, random, flock);
  // Only what is smaller than a grain of sand counts as surface. Anything larger reads as leather.
  const flat = height.blur(5);
  height.map((value, i) => { const up = value - (flat.data[i] as number); return up > 0 ? up / (1 + up * spec.press) : up * 0.9; }).normal();
  const felt = clouds(size, size / 5, 1, random).normal();
  const nap = clouds(size, size / 3, 1, random).normal();
  height.map((value, i) => value + ((felt.data[i] as number) * 0.55 + (nap.data[i] as number) * 0.6) * spec.tooth);
  return { height: height.half().normal(), tone: tone.half().normal(), random };
}

/** Single things caught in the sheet: hairs, bran, lint. Values are strengths, not normalised. */
export function inclusions(size: number, every: number, spec: Partial<FibreSpec> & { tone: () => number }, random: Random): Field {
  const mask = new Field(size);
  layFibres(new Field(size), mask, Math.round((size * size) / every), { length: [3, 14], width: [0.6, 1.2], thick: [1.6, 2.4], curl: 2, grain: 0, order: 0, ...spec }, random);
  return mask;
}

/** Strength of every layer in the light, as a share of the paper's brightness (0.01 is one percent). */
export interface Weights {
  /** The finest grain, where the light catches single ends of fibres. */
  grit: number;
  /** Hollows between fibres are darker. */
  hollow: number;
  /** Light from the upper left over the relief. */
  side: number;
  /** Fibres of different tone. */
  fibre: number;
  /** Warm and cold fibres beside each other. */
  hue: number;
  /** Clouds in the sheet, as you see them against a window. */
  cloud: number;
}

const hex = (colour: string): [number, number, number] => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255) as [number, number, number];

/** Mixes the layers and prints them in the colour of the paper. `extra` adds inclusions. `warmth` turns shade towards brown, as pulp does. */
export function finish(pulp: Pulp, paper: string, weights: Weights, extra: readonly (readonly [Field, number])[] = [], warmth = 1): Baked {
  const { height, tone, random } = pulp;
  const { size } = height;
  const near = height.blur(1);
  const far = height.blur(3);
  // Half as much in every larger size: that is what makes a surface read as paper and not as skin or stone.
  const hollow = height.copy().map((value, i) => value - (near.data[i] as number) * 0.55 - (far.data[i] as number) * 0.4).normal();
  const side = relight(height).normal();
  const cloud = clouds(size, 6, 5, random).normal();
  const grit = new Field(size).map(() => random() + random() + random()).blur(0.35).normal();
  const hue = new Field(size).map(() => random()).blur(0.8).normal();
  const flat = new Field(size, 1).map((one, i) => {
    let sum = one + (hollow.data[i] as number) * weights.hollow + (tone.data[i] as number) * weights.fibre + (cloud.data[i] as number) * weights.cloud + (grit.data[i] as number) * weights.grit;
    for (const [field, strength] of extra) sum += (field.data[i] as number) * strength;
    return sum;
  });
  const light = flat.copy().map((value, i) => value + (side.data[i] as number) * weights.side);
  const colour = paint(paper, light, warmth);
  colour.r.map((value, i) => value * (1 + (hue.data[i] as number) * weights.hue));
  colour.b.map((value, i) => value * (1 - (hue.data[i] as number) * weights.hue * 1.4));
  return { height, tone: flat, light, colour };
}

/** Paper colour times light, with the average exactly on the paper colour. */
export function paint(paper: string, light: Field, warmth: number): Baked["colour"] {
  const [red, green, blue] = hex(paper);
  const mean = light.mean();
  const channel = (value: number, lean: number): Field => light.copy().map((amount) => Math.max(0, Math.min(1, value * (1 + (amount / mean - 1) * (1 + lean * warmth)))));
  return { r: channel(red, -0.14), g: channel(green, 0), b: channel(blue, 0.32) };
}
