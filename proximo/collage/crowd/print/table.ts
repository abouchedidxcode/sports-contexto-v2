/**
 * What the studio writes beside the sheet and the game reads: where every picture lies and how it is pinned together.
 * The sheet is one grey picture. Photos lie on it at full size, next to them small tiles that say what may be coloured and how far the outline is.
 */
export interface SheetTable {
  readonly width: number;
  readonly height: number;
  /** Photo pixels in one world unit, by the number a cell carries. */
  readonly densities: readonly number[];
  readonly heads: readonly HeadEntry[];
  readonly bodies: readonly BodyEntry[];
  /** People who exist in one place only. */
  readonly guests: readonly GuestEntry[];
  /** `CELL` whole numbers for each picture. */
  readonly cells: readonly number[];
}

export type Who = "man" | "woman" | "child";
export interface HeadEntry { readonly who: Who; readonly skin: number; readonly hat: boolean; /** One cell for each of `HEAD_VIEWS`. */ readonly views: readonly number[] }
export interface BodyEntry {
  readonly who: Who;
  /** Cell, neck x and y on the card in thousandths of a unit, and 1 when the hands are printed over the head. By pose name. */
  readonly poses: Readonly<Record<string, readonly [cell: number, neckX: number, neckY: number, over: 0 | 1, view: number]>>;
}

/** Somebody seen from head to toe: legs that stay where they are, a body for every pose, a head, and things that leave the hand. */
export interface GuestEntry {
  readonly name: string;
  readonly skin: number;
  readonly views: readonly number[];
  /** Standing and in the air. */
  readonly legs: readonly [number, number];
  /** How far the soles are below the zero of the picture, in thousandths of a unit. */
  readonly sole: number;
  /** As for everybody, then where the loose thing is, x and y in thousandths. */
  readonly poses: Readonly<Record<string, readonly [cell: number, neckX: number, neckY: number, over: 0 | 1, view: number, thingX: number, thingY: number]>>;
  readonly things: Readonly<Record<string, readonly number[]>>;
}

export const HEAD_VIEWS = ["court", "right", "left", "shout", "down"] as const;

/** Photo x, y, width, height, left and bottom edge in thousandths of a unit, colour tile x and y (0, 0 when nothing is coloured), outline tile x and y, density by number, and what it is. */
export const CELL = 12;
/** What a picture is: somebody on a bench whose legs vanish in the dark, a figure that ends where it ends, or a thing that turns around its own middle. */
export const KIND = { bench: 0, figure: 1, thing: 2 } as const;

/** Outline tiles reach this far past the picture, in units, at this many pixels a unit. They hold the distance to the outline, 0.5 on it, 1 this far outside. */
export const FAR = { margin: 0.12, density: 27, reach: 0.12 } as const;
/** Values below this are outside the figure, above it the tone begins. */
export const RIM = 0.12;
/** Colour tiles: 0 skin, 0.5 leave as it is, 1 cloth or hat. Half the size of the photo. */
export const HALF = 2;

/** How much light skin gives back, from the 0.27 to 0.73 it is described with. Bodies are photographed with `BODY_SKIN` and take the tone of their head in the game. */
export const skinLight = (skin: number): number => 0.25 + ((skin - 0.27) / 0.46) * 0.55;
export const BODY_SKIN = 0.7;
