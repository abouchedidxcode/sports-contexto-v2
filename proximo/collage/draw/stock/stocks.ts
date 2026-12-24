import { seeded } from "../seed";
import type { Seed } from "../seed";

/** Paper stocks as files, baked by `collage/tools/draw/bake.ts`. All of them repeat without a seam. */
export type StockName = "cream" | "news" | "black" | "kraft" | "poster" | "maple" | "core" | "cardEdge";

export interface StockFile {
  /** The finished sheet for the interface, light included. */
  readonly tile: string;
  /** Greyscale for shaders: tone in the upper half, height in the lower half, 128 is neutral in both. `stockTexels` turns it into a texture. */
  readonly map: string;
  /** Pixels per side of one tile. `rows` is its height, the same except for the card edge. */
  readonly size: number;
  readonly rows: number;
  /** Width of one tile on screen, in CSS pixels. Three pixels of the tile for one of these where fine grain matters, two elsewhere. */
  readonly span: number;
  /** Average colour, for the moment before the file is there. */
  readonly paper: string;
  /** How strongly tone and slope show in the finished tile. With both, `dkPaper` looks the same on the stage. Measured on the baked files, not guessed. */
  readonly toneGain: number;
  readonly slopeGain: number;
}

const file = (name: string, paper: string, density: 2 | 3, toneGain: number, slopeGain: number, rows = 512): StockFile =>
  ({ tile: `/collage/stock/${name}.webp`, map: `/collage/stock/${name}-map.webp`, size: 512, rows, span: 512 / density, paper, toneGain, slopeGain });

export const STOCKS: Readonly<Record<StockName, StockFile>> = {
  /** Uncoated cover paper, calm enough for text. */
  cream: file("cream", "#f4e9d0", 3, 0.01, 0.004),
  /** Yellowed newsprint, the page behind it shines through. */
  news: file("news", "#ddd0b4", 2, 0.149, 0.061),
  /** Black construction paper with undyed fibres. Lay `WEAR.black` over it. */
  black: file("black", "#1b1917", 3, 0.291, 0.214),
  /** Brown card. */
  kraft: file("kraft", "#b98b58", 3, 0.184, 0.085),
  /** Printed poster paper in middle grey. Lay it over any spot colour with `background-blend-mode: hard-light`. */
  poster: file("poster", "#808080", 3, 0.236, 0.057),
  /** Pale boards cut from paper, running up and down. */
  maple: file("maple", "#e8d8b5", 2, 0.434, 0.048),
  /** The soft inside of a sheet, for torn lips. */
  core: file("core", "#e6e1d6", 2, 0.31, 0.215),
  /** Corrugated board seen from the side, 512 by 64. Repeat it sideways only. */
  cardEdge: file("card-edge", "#c09762", 2, 3.018, 0.07, 64),
};

/**
 * The tooth all papers share, without which they look like plastic: grains about half a CSS pixel wide, 128 is neutral. Lay it over a finished sheet
 * with `hard-light`: cream gets dark specks and black gets pale ones, as real paper does. `steps` is one spread of it, out of 255.
 */
export const TOOTH = { tile: "/collage/stock/tooth.webp", size: 256, span: 256 / 3, steps: 1.6 } as const;

/**
 * Folds, scratches, scuffs and lint on a sheet of 1024 by 1024 pixels. 128 is untouched: lay it on top with `hard-light`.
 * `folds` says where its two long folds run, one upright and one level, as shares of the sheet.
 */
export const WEAR = {
  black: { tile: "/collage/stock/black-wear.webp", size: 1024, span: 512, folds: { x: 0.705, y: 0.3625 } },
  poster: { tile: "/collage/stock/poster-wear.webp", size: 1024, span: 512, folds: { x: 0.3425, y: 0.6775 } },
} as const;
export type WearName = keyof typeof WEAR;

export interface StockStyle {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition?: string;
  backgroundBlendMode?: string;
  backgroundRepeat?: string;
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
  /** For sheets wider than about 500 pixels: a second, larger layer of grain and larger wear, so the repeat is hard to find. `layStock` with `wide` has no repeat at all. */
  wide?: boolean;
}

/** Inline style for a sheet of paper made from the baked files. */
export function paperStyle(options: PaperStyleOptions = {}): StockStyle {
  const { stock: name = "cream", tint, wear, seed = 1, zoom = 1, wide = false } = options;
  const stock = STOCKS[tint ? "poster" : name];
  const random = seeded(seed, 401);
  const layers: { url: string; span: number; blend: string }[] = [];
  const worn: WearName | null = wear === true ? (name === "black" && !tint ? "black" : "poster") : wear || null;
  const isEdge = name === "cardEdge" && !tint;
  if (worn) layers.push({ url: WEAR[worn].tile, span: WEAR[worn].span * zoom * (wide ? 1.618 : 1), blend: "hard-light" });
  if (!isEdge) layers.push({ url: TOOTH.tile, span: TOOTH.span * zoom, blend: "hard-light" });
  // Black stays black: enlarged grain over it would only turn it grey.
  if (wide && (name !== "black" || tint)) layers.push({ url: STOCKS.poster.tile, span: stock.span * 2.236 * zoom, blend: "hard-light" });
  layers.push({ url: stock.tile, span: stock.span * zoom, blend: tint ? "hard-light" : "normal" });
  return {
    ...(isEdge ? { backgroundRepeat: "repeat-x" } : {}),
    backgroundColor: tint ?? stock.paper,
    backgroundImage: layers.map(({ url }) => `url(${url})`).join(", "),
    backgroundSize: layers.map(({ span }) => `${Number(span.toFixed(3))}px auto`).join(", "),
    backgroundPosition: layers.map(({ span }) => `${-Math.round(random() * span)}px ${isEdge ? 0 : -Math.round(random() * span)}px`).join(", "),
    backgroundBlendMode: layers.map(({ blend }) => blend).join(", "),
  };
}

/** Short form of `paperStyle` for a plain sheet. */
export const stockStyle = (stock: StockName, tint?: string, zoom = 1): StockStyle => paperStyle({ stock, ...(tint ? { tint } : {}), zoom });
