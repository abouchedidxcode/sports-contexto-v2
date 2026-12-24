import { seeded } from "../seed";
import type { Seed } from "../seed";

/** Paper stocks as files, baked by `collage/tools/draw/bake.ts`. All of them repeat without a seam. */
export type StockName = "cream" | "news" | "black" | "kraft" | "poster" | "maple" | "core" | "cardEdge";

export interface StockFile {
  /** The finished sheet for the interface, light included. */
  readonly tile: string;
  /** Greyscale for shaders: tone in the upper half, relief in the lower half, 128 is neutral in both. See `loadStock`. */
  readonly map: string;
  /** Pixels per side of one tile. `rows` is its height, the same except for the card edge. */
  readonly size: number;
  readonly rows: number;
  /** Width of one tile on screen, in CSS pixels. */
  readonly span: number;
  /** Average colour, for the moment before the file is there. */
  readonly paper: string;
  /** How strongly tone and relief should show in a shader: `1 + (tone - 0.5) * toneGain`. */
  readonly toneGain: number;
  readonly reliefGain: number;
}

const file = (name: string, paper: string, toneGain: number, reliefGain: number, rows = 512): StockFile =>
  ({ tile: `/collage/stock/${name}.webp`, map: `/collage/stock/${name}-map.webp`, size: 512, rows, span: 256, paper, toneGain, reliefGain });

export const STOCKS: Readonly<Record<StockName, StockFile>> = {
  /** Uncoated cover paper, calm enough for text. */
  cream: file("cream", "#f4e9d0", 0.09, 0.07),
  /** Yellowed newsprint, the page behind it shines through. */
  news: file("news", "#ddd0b4", 0.22, 0.11),
  /** Black construction paper with undyed fibres. Lay `WEAR.black` over it. */
  black: file("black", "#1b1917", 1.1, 0.9),
  /** Brown card. */
  kraft: file("kraft", "#b98b58", 0.33, 0.16),
  /** Printed poster paper in middle grey. Lay it over any spot colour with `background-blend-mode: hard-light`. */
  poster: file("poster", "#808080", 0.24, 0.15),
  /** Pale boards cut from paper, running up and down. */
  maple: file("maple", "#ead8b4", 0.36, 0.1),
  /** The soft inside of a sheet, for torn lips. */
  core: file("core", "#e6e1d6", 0.4, 0.32),
  /** Corrugated board seen from the side, 512 by 64. Repeat it sideways only. */
  cardEdge: file("card-edge", "#c09762", 2.2, 0.3, 64),
};

/** Folds, scratches, scuffs and lint on a sheet of 1024 by 1024 pixels. 128 is untouched: lay it on top with `hard-light`. */
export const WEAR = {
  black: { tile: "/collage/stock/black-wear.webp", size: 1024, span: 512 },
  poster: { tile: "/collage/stock/poster-wear.webp", size: 1024, span: 512 },
} as const;
export type WearName = keyof typeof WEAR;

export interface StockStyle {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition?: string;
  backgroundBlendMode?: string;
}

export interface PaperStyleOptions {
  stock?: StockName;
  /** Prints the sheet in this colour, on poster paper. */
  tint?: string;
  /** Folds and scratches: a name, or `true` for the set that suits the stock. */
  wear?: WearName | boolean;
  /** Moves the paper under the element, so two sheets next to each other never show the same spot. */
  seed?: Seed;
  /** Size of the grain, 1 is life size on a phone. */
  zoom?: number;
  /** A second, larger layer of grain, so no repeat can be seen on a big sheet. Worth it from about 500 pixels wide. */
  wide?: boolean;
}

/** Inline style for a sheet of paper made from the baked files. */
export function paperStyle(options: PaperStyleOptions = {}): StockStyle {
  const { stock: name = "cream", tint, wear, seed = 1, zoom = 1, wide = false } = options;
  const stock = STOCKS[tint ? "poster" : name];
  const random = seeded(seed, 401);
  const layers: { url: string; span: number; blend: string }[] = [];
  const worn: WearName | null = wear === true ? (name === "black" && !tint ? "black" : "poster") : wear || null;
  if (worn) layers.push({ url: WEAR[worn].tile, span: WEAR[worn].span * zoom, blend: "hard-light" });
  if (wide) layers.push({ url: STOCKS.poster.tile, span: Math.round(stock.span * 1.618 * zoom), blend: name === "black" && !tint ? "color-dodge" : "soft-light" });
  layers.push({ url: stock.tile, span: stock.span * zoom, blend: tint ? "hard-light" : "normal" });
  return {
    backgroundColor: tint ?? stock.paper,
    backgroundImage: layers.map(({ url }) => `url(${url})`).join(", "),
    backgroundSize: layers.map(({ span }) => `${span}px auto`).join(", "),
    backgroundPosition: layers.map(({ span }) => `${-Math.round(random() * span)}px ${-Math.round(random() * span)}px`).join(", "),
    backgroundBlendMode: layers.map(({ blend }) => blend).join(", "),
  };
}

/** Short form of `paperStyle` for a plain sheet. */
export const stockStyle = (stock: StockName, tint?: string, zoom = 1): StockStyle => paperStyle({ stock, ...(tint ? { tint } : {}), zoom });
