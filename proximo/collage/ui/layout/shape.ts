/** tall: phones and upright tablets. wide: desktops and tablets on their side. low: a phone on its side. */
export type Shape = "tall" | "wide" | "low";

export function shapeOf(width: number, height: number): Shape {
  if (width >= 900 && height >= 560) return "wide";
  if (width > height && height < 560) return "low";
  return "tall";
}

/** The part of the window a player can see and use right now. */
export interface View {
  width: number;
  /** Height of the whole window, keyboard included. */
  full: number;
  /** Where the visible part starts, and how tall it is. */
  top: number;
  height: number;
  /** A touch keyboard is covering the rest. */
  keyboard: boolean;
  shape: Shape;
}

/** Less than this is a toolbar sliding away, not a keyboard. */
export const KEYBOARD_MIN = 120;

interface Reading { width: number; full: number; visual: { top: number; height: number; scale: number } | null; overlay: number; typing: boolean; touch: boolean }

/** Turns what browsers report into one view. Zooming with two fingers is not a keyboard and changes nothing. */
export function viewOf({ width, full, visual, overlay, typing, touch }: Reading): View {
  const zoomed = visual !== null && visual.scale > 1.04;
  const seen = visual && !zoomed ? { top: Math.max(0, visual.top), height: Math.min(full, visual.height) } : { top: 0, height: full };
  const height = overlay > 0 ? Math.min(seen.height, full - overlay) : seen.height;
  const keyboard = touch && typing && full - height > KEYBOARD_MIN;
  return keyboard ? { width, full, top: seen.top, height, keyboard, shape: shapeOf(width, full) } : { width, full, top: 0, height: full, keyboard: false, shape: shapeOf(width, full) };
}

/** Where the visible part lies, for the style sheet. `--below` is what the keyboard hides. */
export const viewVars = ({ top, height, full }: View): React.CSSProperties => ({ "--view-top": `${top}px`, "--view-height": `${height}px`, "--below": `${full - top - height}px` }) as React.CSSProperties;

export const sameView = (first: View, second: View): boolean =>
  first.width === second.width && first.full === second.full && first.top === second.top && first.height === second.height && first.keyboard === second.keyboard && first.shape === second.shape;
