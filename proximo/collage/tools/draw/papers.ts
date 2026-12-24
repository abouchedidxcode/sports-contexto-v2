import { clouds, Field } from "./field";
import { finish, inclusions, pulpOf } from "./pulp";
import type { Baked } from "./pulp";
import { showThrough } from "./print-through";

/** Uncoated cover paper: close, calm, a hair and a speck of bran now and then. */
export function cream(size: number): Baked {
  const pulp = pulpOf({ seed: "cream stock", size, layers: 8, long: [10, 40], wide: [0.55, 1.25], press: 0.8, flock: 0.16, order: 0.35, tooth: 0.55, crisp: true });
  const { random } = pulp;
  const hairs = inclusions(size, 9000, { length: [7, 30], width: [0.55, 0.95], tone: () => (random() < 0.62 ? -1 : 0.8) * (0.4 + random() * 0.6) }, random);
  const bran = inclusions(size, 15000, { length: [1.5, 4], width: [0.9, 1.7], tone: () => -(0.4 + random() * 0.9) }, random);
  return finish(pulp, "#f4e9d0", { hollow: 0.0075, side: 0.0085, fibre: 0.0045, cloud: 0.003 }, [[hairs, 0.075], [bran, 0.17]], 1);
}

/** Newsprint: long grey fibres, wood splinters, and the page behind it shining through. */
export function news(size: number): Baked {
  const pulp = pulpOf({ seed: "newsprint", size, layers: 6, long: [12, 54], wide: [0.6, 1.6], press: 0.5, flock: 0.3, order: 0.55, tooth: 0.55 });
  const { random } = pulp;
  const splinters = inclusions(size, 1500, { length: [3, 22], width: [0.55, 1.2], order: 0.5, grain: 0.1, tone: () => (random() < 0.72 ? -1 : 0.7) * (0.25 + random() * 0.75) }, random);
  const specks = inclusions(size, 5200, { length: [1.2, 3.5], width: [0.8, 1.7], tone: () => -(0.3 + random() * 0.9) }, random);
  return finish(pulp, "#ddd0b4", { hollow: 0.017, side: 0.014, fibre: 0.014, cloud: 0.01 }, [[splinters, 0.12], [specks, 0.24], [showThrough(size, random), 0.085]], 1.5);
}

/** Black sugar paper: a pebbled tooth, grey fibres that never took the dye, dust. */
export function black(size: number): Baked {
  const pulp = pulpOf({ seed: "black sugar paper", size, layers: 6, long: [9, 34], wide: [0.8, 1.9], press: 0.25, flock: 0.24, order: 0.2, tooth: 1.1, crisp: true });
  const { random } = pulp;
  const undyed = inclusions(size, 1500, { length: [4, 20], width: [0.55, 1], curl: 3, tone: () => 0.15 + random() * random() * 0.95 }, random);
  const dust = inclusions(size, 5000, { length: [0.8, 2], width: [0.7, 1.3], tone: () => 0.3 + random() * random() * 1.5 }, random);
  return finish(pulp, "#1b1917", { hollow: 0.105, side: 0.115, fibre: 0.06, cloud: 0.035 }, [[undyed, 0.6], [dust, 1.05]], 0.25);
}

/** Brown card: long fibres in one direction, light and dark ones mixed. */
export function kraft(size: number): Baked {
  const pulp = pulpOf({ seed: "kraft card", size, layers: 6, long: [20, 84], wide: [0.6, 1.5], press: 0.5, flock: 0.26, order: 0.66, tooth: 0.5 });
  const { random } = pulp;
  const mixed = inclusions(size, 420, { length: [6, 40], width: [0.55, 1.35], curl: 1.2, order: 0.6, grain: 0.1, tone: () => (random() < 0.52 ? -1 : 0.9) * (0.2 + random() * 0.8) }, random);
  const bark = inclusions(size, 4200, { length: [2, 7], width: [0.9, 2], order: 0.5, grain: 0.1, tone: () => -(0.4 + random()) }, random);
  return finish(pulp, "#b98b58", { hollow: 0.024, side: 0.02, fibre: 0.028, cloud: 0.016 }, [[mixed, 0.12], [bark, 0.22]], 1.2);
}

/** Printed poster paper with its colour left out. The ink sits on the fibres and misses the deepest hollows, which stay pale. */
export function poster(size: number): Baked {
  const pulp = pulpOf({ seed: "poster paper", size, layers: 7, long: [9, 36], wide: [0.6, 1.4], press: 0.55, flock: 0.22, order: 0.3, tooth: 0.9, crisp: true });
  const { random } = pulp;
  const patchy = clouds(size, 11, 4, random).normal();
  const grain = new Field(size).map(() => random());
  // Ink misses single hollows, more of them where the roller pressed less.
  const missed = pulp.height.copy().map((value, i) => {
    const low = -value * 0.62 + (grain.data[i] as number) * 1.55 - 1.9 + (patchy.data[i] as number) * 0.2;
    return low > 0 ? Math.min(1, low * 2.4) * (0.45 + (grain.data[i] as number) * 0.55) : 0;
  }).blur(0.42);
  const flecks = inclusions(size, 5200, { length: [1, 7], width: [0.55, 1.2], tone: () => 0.3 + random() * 0.9 }, random);
  const dark = inclusions(size, 9000, { length: [1, 3], width: [0.8, 1.6], tone: () => -(0.3 + random() * 0.8) }, random);
  return finish(pulp, "#808080", { hollow: 0.019, side: 0.019, fibre: 0.013, cloud: 0.01 }, [[missed, 0.3], [flecks, 0.2], [dark, 0.24]], 0);
}

/** The inside of a sheet where it was ripped open: loose, soft, much rougher than its surface. */
export function core(size: number): Baked {
  const pulp = pulpOf({ seed: "torn core", size, layers: 5, long: [7, 30], wide: [0.55, 1.35], press: 0.1, flock: 0.3, order: 0, tooth: 0.4 });
  const clumps = clouds(size, 34, 3, pulp.random).normal();
  return finish(pulp, "#e6e1d6", { hollow: 0.04, side: 0.04, fibre: 0.014, cloud: 0.01 }, [[clumps, 0.024]], 0.6);
}
