import type { StageFrame } from "../../contract";

/** What the real interface covers after the first guess, measured in the game (24 Dec): the strip above, the sheet below, the column on the right of a wide window. */
export function coveredBy(width: number, height: number, keyboard: boolean): Pick<StageFrame, "top" | "right" | "bottom" | "left"> {
  if (keyboard) return { top: 0, right: 0, bottom: Math.round(height * 0.57), left: 0 };
  if (height < 480) return { top: 73, right: Math.round(width * 0.47), bottom: 0, left: 0 };
  if (width >= 900) return { top: 90, right: Math.round(width * 0.25) - (width > 1200 ? 22 : 0), bottom: 204, left: 0 };
  return { top: 73, right: 0, bottom: height >= 800 && width < 700 ? 291 : 268, left: 0 };
}
