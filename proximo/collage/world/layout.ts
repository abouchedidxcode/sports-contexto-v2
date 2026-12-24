import { ZONE_BAND } from "../contract";

/** Measures of the book in world units. The floor of the court is the page itself, bound along its far edge like a wall calendar. */

/** The binding, far behind the hoop. */
export const SPINE_Z = -7.6;
/** From the binding to the free edge near the camera. */
export const PAGE_LENGTH = 22.4;
export const FREE_Z = SPINE_Z + PAGE_LENGTH;
/** Half the width of an open spread, flaps included. */
export const WING_X = 15;
/** Height on the wall where its black paper ends while a page turns. Above it the back of the page is printed. */
export const HEM = 12.7;
/** The coloured floor around the court ends here, behind and beside it the page is black. */
export const APRON_X = 9.9;
export const APRON_Z = -3.5;

/** The sheets of the court from the bottom up. The page itself carries the far band. */
export const SHEETS = ["far", "deep", "three", "midrange", "paint", "rim"] as const;
export type SheetName = (typeof SHEETS)[number];
export const SHEET_COUNT = SHEETS.length;
/** Distance between two sheets lying on each other. */
export const SHEET_STEP = 0.014;
export const outerOf = (sheet: number): number => ZONE_BAND[SHEETS[sheet] ?? "far"][1];

/** Court lines. */
export const LINES = {
  /** Half the width of a painted line. */
  half: 0.052,
  key: 2.44, lane: 1.8, foul: 4.09, circle: 1.8, arc: 1.3,
  /** The three-point line runs just inside the edge of the mid-range sheet. */
  three: ZONE_BAND.midrange[1] - 0.13,
} as const;
