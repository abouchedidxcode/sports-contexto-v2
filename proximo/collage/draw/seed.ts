/** Repeatable chance. The same seed always gives the same tear, tape or stroke, on every machine. Nothing here runs on import. */
export type Seed = number | string;
export type Random = () => number;
/** Smooth noise along a line, -1 to 1. One unit of `at` is one bump. */
export type Wander = (at: number) => number;

/** A well-mixed 32-bit number from a name or a number. `salt` gives independent numbers from one seed. */
export function seedOf(seed: Seed, salt = 0): number {
  const text = typeof seed === "string" ? seed : `#${seed}`;
  let hash = (0x811c9dc5 ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** Numbers from 0 to 1, one after the other (mulberry32). */
export function seeded(seed: Seed, salt = 0): Random {
  let state = seedOf(seed, salt);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const lattice = (key: number, cell: number): number => {
  let hash = Math.imul((cell | 0) ^ key, 0x27d4eb2d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2147483648 - 1;
};

export function wander(seed: Seed, salt = 0): Wander {
  const key = seedOf(seed, salt);
  return (at) => {
    const cell = Math.floor(at);
    const share = at - cell;
    const ease = share * share * share * (share * (share * 6 - 15) + 10);
    return lattice(key, cell) * (1 - ease) + lattice(key, cell + 1) * ease;
  };
}

/** Smooth noise over a surface, -1 to 1. One unit is one bump. */
export function wander2(seed: Seed, salt = 0): (x: number, y: number) => number {
  const key = seedOf(seed, salt);
  const ease = (share: number): number => share * share * (3 - 2 * share);
  return (x, y) => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    const [sx, sy] = [ease(x - cx), ease(y - cy)];
    const row = (at: number): number => lattice(key + Math.imul(at, 0x5bd1e995), cx) * (1 - sx) + lattice(key + Math.imul(at, 0x5bd1e995), cx + 1) * sx;
    return row(cy) * (1 - sy) + row(cy + 1) * sy;
  };
}

export const between = (random: Random, low: number, high: number): number => low + random() * (high - low);
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
/** 0 below `low`, 1 above `high`, smooth in between. */
export const ramp = (low: number, high: number, value: number): number => {
  const share = clamp((value - low) / (high - low), 0, 1);
  return share * share * (3 - 2 * share);
};
