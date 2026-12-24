import { clouds, Field } from "./field";
import { finish, inclusions, pulpOf } from "./pulp";
import type { Baked } from "./pulp";
import { showThrough } from "./print-through";

/** Uncoated cover paper: close, calm, a hair and a speck of bran now and then. */
export function cream(size: number): Baked {
  const pulp = pulpOf({ seed: "cream stock", size, layers: 8, long: [8, 30], wide: [0.7, 1.25], press: 0.8, flock: 0.14, order: 0.35, tooth: 0.5 });
  const { random } = pulp;
  const hairs = inclusions(size, 7000, { length: [6, 26], width: [0.6, 1], tone: () => (random() < 0.62 ? -1 : 0.8) * (0.4 + random() * 0.6) }, random);
  const bran = inclusions(size, 14000, { length: [1.5, 5], width: [0.9, 1.8], tone: () => -(0.4 + random() * 0.9) }, random);
  return finish(pulp, "#f4e9d0", { grit: 0.0032, hollow: 0.0034, side: 0.0034, fibre: 0.0018, hue: 0.0026, cloud: 0.0012 }, [[hairs, 0.05], [bran, 0.2]], 1);
}

/** Newsprint: long grey fibres, wood splinters, and the page behind it shining through. */
export function news(size: number): Baked {
  const pulp = pulpOf({ seed: "newsprint", size, layers: 6, long: [10, 44], wide: [0.75, 1.5], press: 0.5, flock: 0.24, order: 0.5, tooth: 0.5 });
  const { random } = pulp;
  const splinters = inclusions(size, 1100, { length: [3, 22], width: [0.55, 1.2], order: 0.5, grain: 0.1, tone: () => (random() < 0.72 ? -1 : 0.7) * (0.25 + random() * 0.75) }, random);
  const specks = inclusions(size, 4200, { length: [1.2, 3.5], width: [0.8, 1.7], tone: () => -(0.3 + random() * 0.9) }, random);
  return finish(pulp, "#ddd0b4", { grit: 0.009, hollow: 0.01, side: 0.009, fibre: 0.009, hue: 0.005, cloud: 0.004 }, [[splinters, 0.11], [specks, 0.22], [showThrough(size, random), 0.075]], 1.5);
}

/** Black sugar paper: a fine dry tooth, grey fibres that never took the dye, dust. Black first of all. */
export function black(size: number): Baked {
  const pulp = pulpOf({ seed: "black sugar paper", size, layers: 6, long: [7, 26], wide: [0.8, 1.5], press: 0.25, flock: 0.2, order: 0.2, tooth: 0.6 });
  const { random } = pulp;
  const undyed = inclusions(size, 760, { length: [4, 20], width: [0.55, 1], curl: 3, tone: () => 0.12 + random() * random() * 0.8 }, random);
  const dust = inclusions(size, 2600, { length: [0.8, 2.2], width: [0.7, 1.3], tone: () => 0.3 + random() * random() * 1.6 }, random);
  return finish(pulp, "#1b1917", { grit: 0.048, hollow: 0.05, side: 0.046, fibre: 0.034, hue: 0.012, cloud: 0.014 }, [[undyed, 0.5], [dust, 1.05]], 0.25);
}

/** Brown card: long fibres in one direction, light and dark ones mixed. */
export function kraft(size: number): Baked {
  const pulp = pulpOf({ seed: "kraft card", size, layers: 6, long: [16, 70], wide: [0.7, 1.5], press: 0.5, flock: 0.2, order: 0.66, tooth: 0.45 });
  const { random } = pulp;
  const mixed = inclusions(size, 420, { length: [6, 40], width: [0.55, 1.35], curl: 1.2, order: 0.6, grain: 0.1, tone: () => (random() < 0.52 ? -1 : 0.9) * (0.2 + random() * 0.8) }, random);
  const bark = inclusions(size, 3600, { length: [2, 7], width: [0.9, 2], order: 0.5, grain: 0.1, tone: () => -(0.4 + random()) }, random);
  return finish(pulp, "#b98b58", { grit: 0.012, hollow: 0.015, side: 0.013, fibre: 0.018, hue: 0.006, cloud: 0.006 }, [[mixed, 0.1], [bark, 0.2]], 1.2);
}

/** Printed poster paper with its colour left out. The ink sits on the fibres and misses the deepest hollows, which stay pale. */
export function poster(size: number): Baked {
  const pulp = pulpOf({ seed: "poster paper", size, layers: 7, long: [7, 28], wide: [0.7, 1.3], press: 0.55, flock: 0.18, order: 0.3, tooth: 0.6 });
  const { random } = pulp;
  const patchy = clouds(size, 11, 4, random).normal();
  const grain = new Field(size).map(() => random());
  // Ink misses single hollows, more of them where the roller pressed less.
  const missed = pulp.height.copy().map((value, i) => {
    const low = -value * 0.62 + (grain.data[i] as number) * 1.55 - 1.95 + (patchy.data[i] as number) * 0.2;
    return low > 0 ? Math.min(1, low * 2.4) * (0.45 + (grain.data[i] as number) * 0.55) : 0;
  }).blur(0.35);
  const flecks = inclusions(size, 4200, { length: [1, 7], width: [0.55, 1.2], tone: () => 0.3 + random() * 0.9 }, random);
  const dark = inclusions(size, 2600, { length: [2, 11], width: [0.6, 1.2], tone: () => -(0.25 + random() * 0.75) }, random);
  return finish(pulp, "#808080", { grit: 0.0095, hollow: 0.0105, side: 0.0095, fibre: 0.007, hue: 0.004, cloud: 0.0035 }, [[missed, 0.2], [flecks, 0.16], [dark, 0.15]], 0);
}

/** The inside of a sheet where it was ripped open: loose, soft, much rougher than its surface. */
export function core(size: number): Baked {
  const pulp = pulpOf({ seed: "torn core", size, layers: 5, long: [7, 30], wide: [0.55, 1.35], press: 0.1, flock: 0.3, order: 0, tooth: 0.4 });
  const clumps = clouds(size, 34, 3, pulp.random).normal();
  return finish(pulp, "#e6e1d6", { grit: 0.012, hollow: 0.03, side: 0.03, fibre: 0.014, hue: 0.003, cloud: 0.01 }, [[clumps, 0.024]], 0.6);
}
