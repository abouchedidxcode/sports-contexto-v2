import { clip, layStock, printArt, printClip, printInk, printPaper, printStaple, printTape, sheet, stamp, tape } from "@/collage/draw";
import type { Art, ArtLook, FillLook, FixingOptions, InkDrawing, InkLook, PaperLook, PaperOutline, Picture, PixelStore, SheetOptions, TapeLook, TapeOptions } from "@/collage/draw";

/** Covers the whole canvas with a stock, wear included. */
export function fillWith(context: CanvasRenderingContext2D, store: PixelStore, look: FillLook): void {
  const { canvas } = context;
  const { a: scale, e, f } = context.getTransform();
  const view = { x: -e / scale, y: -f / scale, width: canvas.width, height: canvas.height, scale };
  stamp(context, { ...view, data: layStock(view, 1, look, store) });
}

/** Puts pictures on the table: every method takes a place, a turn in degrees and what to print. */
export interface Table {
  at(x: number, y: number, turn: number, picture: Picture): void;
  paper(x: number, y: number, turn: number, outline: PaperOutline, look?: PaperLook): void;
  sheet(x: number, y: number, turn: number, options: SheetOptions, look?: PaperLook): void;
  tape(x: number, y: number, turn: number, options: TapeOptions, look?: TapeLook): void;
  staple(x: number, y: number, turn: number, options?: FixingOptions): void;
  clip(x: number, y: number, turn: number, half: "front" | "back", options?: FixingOptions): void;
  ink(x: number, y: number, turn: number, drawing: InkDrawing, look?: InkLook): void;
  sticker(x: number, y: number, turn: number, art: Art, look: ArtLook): void;
}

export function tableOf(context: CanvasRenderingContext2D, store: PixelStore, scale: number): Table {
  const at: Table["at"] = (x, y, turn, picture) => {
    context.save();
    context.translate(x, y);
    context.rotate((turn * Math.PI) / 180);
    stamp(context, picture);
    context.restore();
  };
  return {
    at,
    paper: (x, y, turn, outline, look = {}) => at(x, y, turn, printPaper(outline, look, scale, store)),
    sheet: (x, y, turn, options, look = {}) => at(x, y, turn, printPaper(sheet(options), { seed: options.seed ?? 1, ...look }, scale, store)),
    tape: (x, y, turn, options, look = {}) => at(x, y, turn, printTape(tape(options), { seed: options.seed ?? 1, ...look }, scale, store)),
    staple: (x, y, turn, options = {}) => at(x, y, turn, printStaple(options, scale)),
    clip: (x, y, turn, half, options = {}) => at(x, y, turn, printClip(clip(options)[half], options, scale)),
    ink: (x, y, turn, drawing, look = {}) => at(x, y, turn, printInk(drawing, look, scale, store)),
    sticker: (x, y, turn, art, look) => at(x, y, turn, printArt(art, look, scale, store)),
  };
}

/** A paint that shows a part of another one, enlarged by the bench it hangs on. */
export const closeUp = <Args extends readonly unknown[]>(x: number, y: number, paint: (context: CanvasRenderingContext2D, ...rest: Args) => void) => (context: CanvasRenderingContext2D, ...rest: Args): void => {
  context.translate(-x, -y);
  paint(context, ...rest);
};
