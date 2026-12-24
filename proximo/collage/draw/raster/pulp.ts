import { seeded } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import type { StockName } from "../stock/stocks";
import { TOOTH } from "../stock/stocks";
import { read, soft } from "./grain";

type Look = (x: number, y: number) => number;

/** The fibres of a sheet at any place, in CSS pixels. All three are about -1 to 1 with rare peaks beyond. */
export interface Pulp {
  /** Fibres, sharp. Read it at two or three times the place to get finer ones. */
  readonly near: Look;
  /** Fibres, smooth when enlarged. */
  readonly far: Look;
  /** The tooth of the surface, grains half a CSS pixel wide. */
  readonly grain: Look;
}

const nothing: Look = () => 0;

export function pulpOf(store: PixelStore, seed: Seed): Pulp {
  const random = seeded(seed, 361);
  const [dx, dy] = [random() * 512, random() * 512];
  const { core } = store.stock;
  const map = core?.relief;
  const { tooth } = store;
  const density = TOOTH.size / TOOTH.span;
  return {
    near: core && map ? (x, y) => (read(map, core.size, core.rows, x + dx, y + dy) - 0.5) * 8 : nothing,
    // Turned a little, so the rows of the baked sheet never line up with the picture.
    far: core && map ? (x, y) => (soft(map, core.size, core.rows, x * 0.81 - y * 0.59 + dy, x * 0.59 + y * 0.81 + dx) - 0.5) * 8 : nothing,
    grain: tooth ? (x, y) => ((read(tooth.marks, tooth.size, tooth.size, x * density + dx, y * density + dy) * 255 - 128) / TOOTH.steps) : nothing,
  };
}

/** The inside of a sheet, where it was ripped: cool white under a print, warm in cream paper, grey in black. */
export const coreOf = (stock: StockName, tint?: string): string => (tint ? "#dddeda" : stock === "black" ? "#8d8983" : stock === "kraft" ? "#dcc6a4" : stock === "news" ? "#e9e2d1" : "#efe9dc");
