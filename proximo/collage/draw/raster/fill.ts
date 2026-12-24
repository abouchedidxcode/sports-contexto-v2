import { clamp, seeded } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { STOCKS } from "../stock/stocks";
import type { StockName, WearName } from "../stock/stocks";
import { coarse, soft } from "./grain";
import { hardLight, rgbOf } from "./picture";
import type { View } from "./plane";
import { rubWear } from "./wear";

export interface FillLook {
  stock?: StockName;
  /** Printed in this colour instead of the paper's own. */
  tint?: string;
  /** Scratches and old wrinkles from the baked sheet, 0 to 1. */
  wear?: number;
  /** For sheets larger than about 500 CSS pixels: folds run from side to side and no scratch ever comes back. */
  wide?: boolean;
  seed?: Seed;
}

/** For every pixel along one side: which two pixels of the tile, and how far between them. */
interface Steps { readonly low: Int32Array; readonly high: Int32Array; readonly part: Float32Array }

function stepsOf(count: number, start: number, step: number, size: number, stride: number): Steps {
  const [low, high, part] = [new Int32Array(count), new Int32Array(count), new Float32Array(count)];
  for (let i = 0; i < count; i++) {
    const at = start + (i + 0.5) * step - 0.5;
    const cell = Math.floor(at);
    low[i] = (((cell % size) + size) % size) * stride;
    high[i] = (((cell + 1) % size + size) % size) * stride;
    part[i] = at - cell;
  }
  return { low, high, part };
}

/** The tile, enlarged or reduced, each channel through its own table of 256 tones. */
function layTile(out: Uint8ClampedArray, width: number, height: number, tile: Uint8ClampedArray, across: Steps, down: Steps, inks: readonly Float32Array[], isClose: boolean): void {
  for (let y = 0, i = 0; y < height; y++) {
    const [above, below, lower] = [down.low[y] as number, down.high[y] as number, down.part[y] as number];
    for (let x = 0; x < width; x++, i += 4) {
      const left = across.low[x] as number;
      if (!isClose) {
        for (let channel = 0; channel < 3; channel++) out[i + channel] = (inks[channel] as Float32Array)[tile[above + left + channel] as number] as number;
        continue;
      }
      const right = across.high[x] as number;
      const further = across.part[x] as number;
      const [nw, ne, sw, se] = [(1 - further) * (1 - lower), further * (1 - lower), (1 - further) * lower, further * lower];
      for (let channel = 0; channel < 3; channel++) {
        const grain = (tile[above + left + channel] as number) * nw + (tile[above + right + channel] as number) * ne + (tile[below + left + channel] as number) * sw + (tile[below + right + channel] as number) * se;
        out[i + channel] = (inks[channel] as Float32Array)[(grain + 0.5) | 0] as number;
      }
    }
  }
}

/** Covers a window with paper: grain, print, wear, and the slight waves no sheet is free of. RGBA, every pixel opaque. */
export function layStock(view: View, unit: number, look: FillLook, store: PixelStore): Uint8ClampedArray<ArrayBuffer> {
  const { stock = "cream", tint, wear = 0, wide = false, seed = 1 } = look;
  const { width, height, scale } = view;
  const fine = scale * unit;
  const random = seeded(seed, 371);
  const face = store.stock[tint ? "poster" : stock];
  const base = rgbOf(tint ?? STOCKS[stock].paper);
  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  const { size, rows, tile, relief } = face ?? { size: 1, rows: 1 };
  const [left, top] = [view.x / unit, view.y / unit];
  const place = [random() * size, random() * rows] as const;
  if (tile) {
    const inks = base.map((tone) => Float32Array.from({ length: 256 }, (_, grain) => (tint ? hardLight(tone / 255, grain / 255) * 255 : grain)));
    // Up to life size a pixel of the tile is a pixel of ours or less. Beyond that read between them.
    layTile(out, width, height, tile, stepsOf(width, left * 2 + place[0], 2 / fine, size, 4), stepsOf(height, top * 2 + place[1], 2 / fine, rows, size * 4), inks, fine > 2.3);
  } else for (let i = 0; i < out.length; i++) if (i % 4 < 3) out[i] = base[i % 4] as number;

  if (relief) {
    const waves = coarse(width, height, Math.max(4, Math.round(8 * fine)), (x, y) => 1 + (soft(relief, size, rows, (x / fine) * 0.037 + 90, (y / fine) * 0.037 + 40) - 0.5) * 0.066);
    // A finer layer keeps the grain crisp where the picture is much larger than the baked sheet.
    const crisp = clamp((fine - 2) / 4, 0, 1) * 0.12;
    const [detailX, detailY] = [stepsOf(width, left * 5.7 + random() * size, 5.7 / fine, size, 1), stepsOf(height, top * 5.7 + random() * rows, 5.7 / fine, rows, size)];
    for (let y = 0, i = 0; y < height; y++) {
      const row = detailY.low[y] as number;
      for (let x = 0; x < width; x++, i += 4) {
        const light = waves(x, y) + (crisp > 0 ? ((relief[row + (detailX.low[x] as number)] as number) / 255 - 0.5) * crisp : 0);
        for (let channel = 0; channel < 3; channel++) out[i + channel] = (out[i + channel] as number) * light;
      }
    }
  }
  const name: WearName = stock === "black" && !tint ? "black" : "poster";
  const worn = store.wear[name];
  if (worn && wear > 0) rubWear(out, view, unit, worn, { name, strength: wear, wide, seed });
  return out;
}
