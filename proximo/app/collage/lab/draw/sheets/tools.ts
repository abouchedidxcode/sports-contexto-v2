import { hardLight, printPaper, read as readPlane, sheet, stamp } from "@/collage/draw";
import type { PaperLook, PaperOutline, PixelStore, SheetOptions } from "@/collage/draw";

/** Covers the bench with a stock, folds included. */
export function fillWith(context: CanvasRenderingContext2D, store: PixelStore, name: "black" | "cream" | "maple" | "kraft" | "news", worn = 0.9): void {
  const { canvas } = context;
  const { a: scale, e, f } = context.getTransform();
  const stock = store.stock[name];
  const wear = store.wear[name === "black" ? "black" : "poster"];
  if (!stock?.tile) return;
  const image = context.createImageData(canvas.width, canvas.height);
  const plane = (data: Uint8ClampedArray, c: number, u: number, v: number): number => {
    const [fu, fv] = [Math.floor(u), Math.floor(v)];
    const [du, dv] = [u - fu, v - fv];
    const get = (x: number, y: number): number => data[((y % stock.rows) * stock.size + (x % stock.size)) * 4 + c] as number;
    return (get(fu, fv) * (1 - du) + get(fu + 1, fv) * du) * (1 - dv) + (get(fu, fv + 1) * (1 - du) + get(fu + 1, fv + 1) * du) * dv;
  };
  for (let y = 0, i = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++, i += 4) {
    const u = ((x - e) / scale) * 2 + 90;
    const v = ((y - f) / scale) * 2 + 50;
    const mark = wear ? 0.5 + (readPlane(wear.marks, wear.size, wear.size, u + 60, v + 900) - 0.5) * worn : 0.5;
    for (let c = 0; c < 3; c++) image.data[i + c] = hardLight(plane(stock.tile, c, u, v) / 255, mark) * 255;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}

export function lay(context: CanvasRenderingContext2D, store: PixelStore, scale: number, paper: PaperOutline, x: number, y: number, look: PaperLook = {}, turn = 0): void {
  context.save();
  context.translate(x, y);
  context.rotate((turn * Math.PI) / 180);
  stamp(context, printPaper(paper, look, scale, store));
  context.restore();
}

export const put = (context: CanvasRenderingContext2D, store: PixelStore, scale: number, x: number, y: number, options: SheetOptions, look: PaperLook = {}, turn = 0): void =>
  lay(context, store, scale, sheet(options), x, y, { seed: options.seed ?? 1, ...look }, turn);
