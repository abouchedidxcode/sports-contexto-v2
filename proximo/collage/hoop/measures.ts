import { BOARD_Z, RIM_HEIGHT, RIM_RADIUS } from "../contract/court";

/**
 * Sizes in world units, read off the approved picture: the rim there is a third as wide as the board, its middle hangs a little above the pads.
 * Heights belong to the playing view, 23 degrees from above, where things further back slide up behind things in front.
 */
export const RIM = {
  y: RIM_HEIGHT,
  radius: RIM_RADIUS,
  /** Half the thickness of the tube with its ink lines, and of the coloured band between them. */
  half: 0.037,
  band: 0.0205,
  /** Where the ring is bolted on. It bends around this line. */
  hingeZ: -0.5,
} as const;

/** The layers of the pop-up, from the back to the front. */
export const LAYER = { rays: BOARD_Z - 0.16, tower: -2.2, base: -2.02, board: BOARD_Z, plate: BOARD_Z + 0.085 } as const;

/** The net is see-through, so it is painted after everything solid and after the soft shadows of the paper kit, which would lie on top of it otherwise. */
export const NET_ORDER = 42;

/** Thickness of the cards, and how far the scissors press a slope into their edge. The print stops there. */
export const CARD = { board: 0.05, stand: 0.045, plate: 0.018, slope: 0.021 } as const;

/**
 * The board is drawn in the heights of the first sketch and hung a little higher and flatter, so that ring, target and pads lie on top of each other as in
 * the approved picture. There the hoop is high up in the window, seen from about 16 degrees.
 */
export const hung = (y: number): number => 2.6 + (y - 2.505) * 0.952;

/**
 * A drawing is made to be looked at from one place. The approved pictures look into the ring from eleven degrees. Up there at the top of the window a phone
 * looks into it from sixteen, so the ring is flatter than a real one, a wide window from ten, so it is deeper and the board hangs higher behind it.
 */
export interface Sight { /** Depth of ring and net against their width. */ deep: number; /** How much higher the board hangs. */ lift: number }
export const sightFor = (window: { width: number; height: number } | undefined): Sight => (window && window.width > window.height ? { deep: 1.2, lift: 0.078 } : { deep: 0.76, lift: 0 });

/** How far the colours sit off the black, to the lower right. */
export const SLIP = [0.009, -0.011] as const;
