import type { StageFrame } from "../../contract";

type Insets = Pick<StageFrame, "top" | "right" | "bottom" | "left">;
/** Left, top, width, height in pixels. */
type Sheet = readonly [left: number, top: number, width: number, height: number];

/** What of the interface is on the screen: the round with its strip and sheet, nothing at all while a player is uncovered, and their card afterwards. */
export type Phase = "playing" | "uncovering" | "found";

/** What the real interface covers after the first guess, measured in the game (24 Dec): the strip above, the sheet below, the column on the right of a wide window. */
export function coveredBy(width: number, height: number, keyboard: boolean, phase: Phase = "playing"): Insets {
  if (phase === "uncovering") return { top: 0, right: 0, bottom: 0, left: 0 };
  if (phase === "found") return cardAt(width, height);
  if (keyboard) return { top: 0, right: 0, bottom: Math.round(Math.min(599, height * 0.72)), left: 0 };
  if (height < 480) return { top: 73, right: Math.round(width * 0.47), bottom: 0, left: 0 };
  if (width >= 900) return { top: 90, right: Math.round(width * 0.25) - (width > 1200 ? 22 : 0), bottom: 204, left: 0 };
  return { top: 73, right: 0, bottom: height >= 800 && width < 700 ? 291 : 268, left: 0 };
}

/** The card with the name, the points and the way on: below on a phone, beside the player on everything wider. */
function cardAt(width: number, height: number): Insets {
  if (height < 480) return { top: 0, right: Math.round(width * 0.47), bottom: 0, left: 0 };
  if (width >= 900) return { top: 0, right: Math.round(Math.min(Math.max(width * 0.33, 392), 486) + Math.min(Math.max(width * 0.04, 24), 74)), bottom: 0, left: 0 };
  return { top: 0, right: 0, bottom: height < 720 ? 330 : 379, left: 0 };
}

/** The clock, the clues, the switches and the shirts. They hang in front of the court and do not count as covered, but a face behind them is not seen. */
export function clippingsAt(width: number, height: number, keyboard: boolean): readonly Sheet[] {
  if (keyboard) return [[18, 5, 100, 132], [width - 106, 5, 98, 88]];
  if (height < 480) return [[17, 74, 98, 186], [345, 74, 96, 114]];
  if (width >= 900) return height > 820 ? [[72, 116, 208, 420], [width - 530, 24, 146, 154]] : [[24, 100, 172, 344], [width - 400, 24, 120, 126]];
  const scale = height <= 660 ? 0.72 : height <= 740 ? 0.84 : 1;
  const edge = width >= 600 ? 34 : 14;
  return [[edge, 76, 146 * scale, 196 * scale], [width - edge - 100, 76, 98, 50 + 52 * scale]];
}

const laid: HTMLElement[] = [];

/** Sheets of paper where the interface will lie, so a picture is judged by what a player gets to see of it. Takes the old ones away first. */
export function layTheTable({ width, height, keyboard, top, right, bottom }: StageFrame, phase: Phase = "playing"): void {
  for (const sheet of laid.splice(0)) sheet.remove();
  const sheets: readonly Sheet[] = [
    [0, 0, width - right, Math.max(top - 6, 0)], [0, height - Math.max(bottom - 6, 0), width - right, Math.max(bottom - 6, 0)], [width - Math.max(right - 6, 0), 0, Math.max(right - 6, 0), height],
    ...(phase === "playing" ? clippingsAt(width, height, keyboard) : []),
  ];
  for (const [left, from, wide, tall] of sheets) {
    const sheet = document.createElement("div");
    Object.assign(sheet.style, { position: "fixed", zIndex: "2", background: "#efe6d3", left: `${left}px`, top: `${from}px`, width: `${wide}px`, height: `${tall}px` });
    document.body.append(sheet);
    laid.push(sheet);
  }
}
