import type { StageFrame } from "../../contract";
import type { Box } from "./lens";

/** Height of the strip along the top of a phone. Everything on the wall hangs from it. */
const STRIP = 63;
const clamp = (value: number, least: number, most: number): number => Math.min(Math.max(value, least), most);

/**
 * Where paper of the interface hangs over the court, for the clues that are up. Measured on the finished interface (24 Dec) at 390x844, 360x640,
 * 768x1024, 1024x768 and 1440x900 with one clue and with all four, in the unit the interface uses itself: one em of the wall.
 */
export function clippings(frame: StageFrame, clues: ReadonlySet<number>): Box[] {
  return frame.width >= 900 && frame.height >= 560 ? besideTheStrip(frame, clues) : belowTheStrip(frame, clues);
}

/** Phones and upright tablets: clock, worth and position on the left, switches and facts on the right. The row of shirts is part of the frame. */
function belowTheStrip({ width, right: covered }: StageFrame, clues: ReadonlySet<number>): Box[] {
  const em = width >= 600 ? 12.5 : 10;
  const right = width - covered;
  const facts = Number(clues.has(3)) + Number(clues.has(4));
  return [
    { left: 0, top: 0, right: em * 15.2, bottom: STRIP + em * (clues.has(1) ? 13.5 : 8.1) },
    { left: right - 101, top: 0, right, bottom: 112 },
    ...(facts > 0 ? [{ left: right - em * 13.2, top: 0, right, bottom: STRIP + em * (facts > 1 ? 12.7 : 9.6) }] : []),
  ];
}

/** Desktops: everything hangs left and right of the strip, the results in a column at the edge of the window. */
function besideTheStrip({ width, height }: StageFrame, clues: ReadonlySet<number>): Box[] {
  const em = clamp(Math.min(width * 0.012, height * 0.0195), 13, 20);
  const narrow = width <= 1180;
  const middle = width / 2;
  const paper = (left: number, right: number, bottom: number): Box => ({ left: middle + left * em, top: 0, right: middle + right * em, bottom: bottom * em });
  return [
    paper(-26, -12.7, 11.9),
    { left: width - clamp(width * 0.205, 252, 330), top: 0, right: width, bottom: height * 0.54 + (narrow ? em * 10.4 - 24 : 42) },
    ...(clues.has(1) ? [paper(-36.8, -24, 9.9)] : []),
    ...(clues.has(2) ? [paper(13.8, 25, 9.4)] : []),
    ...(clues.has(3) ? [paper(-38.1, -25, 14.4)] : []),
    ...(clues.has(4) ? [narrow ? paper(-25.4, -12.4, 15.6) : paper(13.8, 24.8, 14.6)] : []),
  ];
}
