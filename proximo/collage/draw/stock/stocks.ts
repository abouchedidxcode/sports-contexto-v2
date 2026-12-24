/** Paper stocks as files, baked by `collage/tools/draw/bake.ts`. All of them repeat without a seam. */
export type StockName = "cream" | "news" | "black" | "kraft" | "poster";

export interface StockFile {
  /** The finished sheet for the interface, light included. */
  readonly tile: string;
  /** Greyscale for shaders: tone in the upper half, relief in the lower half, 128 is neutral in both. */
  readonly map: string;
  /** Pixels per side of one tile. */
  readonly size: number;
  /** Size of one tile on screen, in CSS pixels. */
  readonly span: number;
  /** Average colour, for the moment before the file is there. */
  readonly paper: string;
}

const file = (name: string, paper: string): StockFile => ({ tile: `/collage/stock/${name}.webp`, map: `/collage/stock/${name}-map.webp`, size: 512, span: 256, paper });

export const STOCKS: Readonly<Record<StockName, StockFile>> = {
  cream: file("cream", "#f4e9d0"),
  news: file("news", "#ddd0b4"),
  black: file("black", "#1b1917"),
  kraft: file("kraft", "#b98b58"),
  /** Middle grey. Lay it over any spot colour with `background-blend-mode: hard-light`. */
  poster: file("poster", "#808080"),
};

export interface StockStyle { backgroundColor: string; backgroundImage: string; backgroundSize: string; backgroundBlendMode?: string }

/** Inline style for a sheet of paper. `tint` prints the sheet in a colour and works with every palette. */
export function stockStyle(name: StockName, tint?: string, zoom = 1): StockStyle {
  const stock = STOCKS[tint ? "poster" : name];
  const span = `${stock.span * zoom}px ${stock.span * zoom}px`;
  const style: StockStyle = { backgroundColor: tint ?? stock.paper, backgroundImage: `url(${stock.tile})`, backgroundSize: span };
  return tint ? { ...style, backgroundBlendMode: "hard-light" } : style;
}
