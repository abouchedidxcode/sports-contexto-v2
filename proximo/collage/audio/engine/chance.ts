/** Randomness that can be repeated. The game rolls real dice, the lab and the tests bring a seed. */
export type Dice = () => number;

export function dice(seed: number): Dice {
  let state = (seed * 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deals every number below `size` once before any comes again, and never the same one twice in a row. */
export interface Bag { next(size: number): number }

export function createBag(roll: Dice): Bag {
  let left: number[] = [];
  let last = -1;
  let known = 0;
  return {
    next(size) {
      if (size <= 1) return 0;
      if (known !== size || left.length === 0) {
        known = size;
        left = Array.from({ length: size }, (_, i) => i);
        for (let i = size - 1; i > 0; i--) {
          const j = Math.floor(roll() * (i + 1));
          [left[i], left[j]] = [left[j] as number, left[i] as number];
        }
        if (left[left.length - 1] === last) left.unshift(left.pop() as number);
      }
      last = left.pop() as number;
      return last;
    },
  };
}
