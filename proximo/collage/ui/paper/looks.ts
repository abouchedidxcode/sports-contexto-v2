import type { Theme, ToneName } from "../theme/theme";
import type { Draw } from "./press";

export interface Line { left: number; right: number; top: number; bottom: number }

/** One printing job: a look, at a size, in a palette. */
export interface Job {
  /** Behind the words. */
  back: Draw;
  /** Over the words: tape, folds and scuffs that run across the print. Null when the look has none. */
  front: Draw | null;
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  scale: number;
  theme: Theme;
  seed: number;
  /** Lines of text, for looks that hug their words. */
  lines: readonly Line[];
}

export interface TapeSpot { corner: "tl" | "tr" | "bl" | "br" | "top"; long?: number; turn?: number; tint?: ToneName; dx?: number; dy?: number }

/** What a piece of paper looks like. The painter for each kind is in `painters`. */
export type Look =
  /** The big sheet along the bottom, cream unless told otherwise. */
  | { kind: "panel"; tone?: ToneName; tape?: readonly TapeSpot[]; staples?: boolean; bottom?: "torn" | "flush" }
  /** A strip that comes out of one side of the window. */
  | { kind: "strip"; from?: "top" | "right"; tone?: ToneName }
  /** A torn scrap in any colour. `hug` follows the lines of its text. */
  | { kind: "scrap"; tone: ToneName; hug?: boolean; tape?: readonly TapeSpot[]; pin?: ToneName; staple?: boolean; dots?: boolean; tear?: number; wear?: number; lift?: number; sides?: "all" | "ends" | "top" | "bottom" }
  /** Two papers taped together: the main thing to press. */
  | { kind: "label"; top: ToneName; under: ToneName; tape?: boolean; fold?: boolean }
  /** A plain snipped label. */
  | { kind: "snip"; tone: ToneName; tape?: readonly TapeSpot[]; clip?: boolean; wear?: number; lift?: number }
  /** A window torn in the panel with a framed line behind it. */
  | { kind: "slot" }
  /** The shot clock's housing. */
  | { kind: "clock"; tone: ToneName; tape?: readonly TapeSpot[] }
  /** A starburst sticker. */
  | { kind: "burst"; tone: ToneName; points?: number; deep?: number }
  /** A team's shirt on a card, in any colours. */
  | { kind: "shirt"; body: string; trim: string; piping: string; label: string }
  /** A whole page from the magazine. */
  | { kind: "page"; tone: ToneName; torn?: "left" | "right" | "top" | "bottom" | "none"; staples?: boolean; tape?: readonly TapeSpot[] };

/** How far a look reaches past its box, in CSS pixels. */
export const BLEED = 22;

export const hasFront = (look: Look): boolean =>
  look.kind === "label" || (look.kind === "clock" && Boolean(look.tape)) || (look.kind === "scrap" && (Boolean(look.tape) || Boolean(look.pin) || Boolean(look.staple) || look.hug === true)) || (look.kind === "snip" && Boolean(look.tape)) || (look.kind === "page" && Boolean(look.tape));
