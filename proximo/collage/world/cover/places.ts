import type { StageFrame } from "../../contract";
import { freeHeight, freeWidth } from "../../engine/framing";
import { FREE_Z, PAGE_LENGTH, SPINE_Z, WING_X } from "../layout";
import { LINK_HEIGHT } from "../pen/doll";

/** Somebody in the row on the cover: feet and size of one link of the chain, one wide. */
export interface Link { x: number; y: number; size: number; row: number }
export interface CoverPlan {
  /** Half the width of the closed magazine. */
  half: number;
  links: readonly Link[];
  /** Where the floor of the picture begins. */
  floor: number;
  /** Middle of the big ball. */
  ball: { x: number; y: number; radius: number };
}

const MIDDLE = (FREE_Z + SPINE_Z) / 2;
/** Black desk seen around the magazine, as a share of its size. */
const AROUND = { wide: 1.075, tall: 1.05 } as const;

/** Half the width of the closed magazine. On a phone it is folded to the shape of the screen, on a desk it lies there in its full width. */
export const closedHalf = (frame: StageFrame): number => Math.min(WING_X, Math.max(5.2, (PAGE_LENGTH * freeWidth(frame)) / Math.max(frame.height, 1) / 2));

/** World units to a pixel while the whole magazine fills the window. */
export const unitsFor = (frame: StageFrame, half: number): number => Math.max((half * 2 * AROUND.wide) / freeWidth(frame), (PAGE_LENGTH * AROUND.tall) / Math.max(frame.height, 1));

/** The part of the page that no title and no button covers, from top to bottom. */
export function openPart(frame: StageFrame, half: number): { top: number; bottom: number } {
  const units = unitsFor(frame, half);
  const at = (pixel: number): number => MIDDLE + (pixel - frame.height / 2) * units;
  return { top: Math.max(SPINE_Z + 1, at(frame.top)), bottom: Math.min(FREE_Z - 1, at(frame.height - frame.bottom)) };
}

/** Seven in a row where they get as big that way, otherwise four in front and three behind them. */
export function planCover(frame: StageFrame): CoverPlan {
  const half = closedHalf(frame);
  const { top, bottom } = openPart(frame, half);
  const room = Math.max(bottom - top, 5);
  const wide = half * 2;
  const [one, two] = [Math.min((wide * 0.95) / 7, room / (LINK_HEIGHT * 1.1)), Math.min((wide * 0.945) / 4, room / (LINK_HEIGHT * 1.6))];
  const deep = two > one * 1.15;
  const size = deep ? two : one;
  const tall = size * LINK_HEIGHT;
  const feet = bottom - (room - tall * (deep ? 1.56 : 1.05)) * 0.3 - size * 0.1;
  const row = (count: number, y: number, scale: number, which: number): Link[] => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * scale, y, size: scale, row: which }));
  const links = deep ? [...row(4, feet, size, 0), ...row(3, feet - tall * 0.56, size * 0.97, 1)] : row(7, feet, size, 0);
  const ball = deep ? { x: 0, y: feet - tall * 0.98, radius: Math.min(half * 0.94, room * 0.56) } : { x: 0, y: feet - tall * 0.66, radius: Math.min(half * 0.94, tall * 1.02) };
  return { half, links, floor: feet - tall * 0.2, ball };
}
