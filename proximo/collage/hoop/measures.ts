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

/** Thickness of the cards, and how far the scissors press a slope into their edge. The print stops there. */
export const CARD = { board: 0.05, stand: 0.045, slope: 0.021 } as const;

/** How far the colours sit off the black, to the lower right. */
export const SLIP = [0.009, -0.011] as const;
