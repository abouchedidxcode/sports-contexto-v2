/** Every sheet of skin and cloth that is wrapped around the solid. One row of rings each, all in one mesh. */
export const PATCHES = [
  "torso", "neck", "armL", "armR", "legL", "legR", "palmL", "palmR",
  "thumbL", "indexL", "middleL", "ringL", "littleL", "thumbR", "indexR", "middleR", "ringR", "littleR",
  "jersey", "shortsL", "shortsR",
] as const;
export type Patch = (typeof PATCHES)[number];
export const patchIndex = (name: Patch): number => PATCHES.indexOf(name);

/** Rings along and segments around, for the largest print. Smaller prints take a share of the segments and every ring. */
export const GRID: Record<Patch, readonly [number, number]> = {
  torso: [26, 48], neck: [10, 28], armL: [44, 28], armR: [44, 28], legL: [44, 32], legR: [44, 32], palmL: [12, 24], palmR: [12, 24],
  thumbL: [14, 12], indexL: [16, 12], middleL: [16, 12], ringL: [16, 12], littleL: [16, 12], thumbR: [14, 12], indexR: [16, 12], middleR: [16, 12], ringR: [16, 12], littleR: [16, 12],
  jersey: [40, 88], shortsL: [34, 72], shortsR: [34, 72],
};
/** Which material draws it. */
export const CLOTH: ReadonlySet<Patch> = new Set<Patch>(["jersey", "shortsL", "shortsR"]);
export const MOST_RINGS = 44;
