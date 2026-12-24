/** Pixels of a world unit at the hoop in the playing view, for every pixel of the window's height. */
const UNIT = { phone: 0.081, wide: 0.1 } as const;

/**
 * The distance between two print dots. As fine as this window can still show as dots in the playing view, never finer than on the approved picture. It
 * depends on the window alone: when the camera goes closer the dots grow, as on a real print.
 */
export const pitchFor = (width: number, height: number): number => Math.min(0.056, Math.max(0.026, 4.3 / (height * (width > height ? UNIT.wide : UNIT.phone))));
