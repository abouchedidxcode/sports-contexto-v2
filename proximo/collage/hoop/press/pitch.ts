/** Pixels of a world unit in the playing view, for every pixel of the window's height: the phone and the wide window differ little. */
const UNIT = 0.078;

/**
 * The distance between two print dots. As fine as this window can still show as dots in the playing view, never finer than on the approved picture. It
 * depends on the window alone: when the camera goes closer the dots grow, as on a real print.
 */
export const pitchFor = (tall: number): number => Math.min(0.056, Math.max(0.026, 4.3 / (tall * UNIT)));
