/** Seeded chance, so the same scrap is torn the same way every time it is printed. */
export type Random = () => number;

/** Small, fast generator (mulberry32). */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from a word (FNV-1a), so a player or a label always gets its own tear. */
export function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** Smooth noise along a line, -1 to 1. One unit of `at` is one bump. */
export function ripple(seed: number): (at: number) => number {
  const height = (index: number): number => {
    let hash = Math.imul((index | 0) ^ (seed | 0), 0x27d4eb2d);
    hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    return ((hash ^ (hash >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (at) => {
    const left = Math.floor(at);
    const share = at - left;
    const ease = share * share * (3 - 2 * share);
    return height(left) * (1 - ease) + height(left + 1) * ease;
  };
}

export const between = (random: Random, low: number, high: number): number => low + random() * (high - low);
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
