import { clamp, seeded } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { STOCKS } from "../stock/stocks";
import type { StockName, WearName } from "../stock/stocks";
import { coarse, soft } from "./grain";
import { hardLight, rgbOf } from "./picture";
import type { View } from "./plane";

export interface FillLook {
  stock?: StockName;
  /** Printed in this colour instead of the paper's own. */
  tint?: string;
  /** Scratches and old wrinkles from the baked sheet, 0 to 1. */
  wear?: number;
  seed?: Seed;
}

/** For every pixel along one side: which two pixels of the tile, and how far between them. */
function along(count: number, start: number, step: number, size: number, stride: number): { low: Int32Array; high: Int32Array; part: Float32Array } {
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

/** Covers a window with paper: grain, print, wear, and the slight waves no sheet is free of. RGBA, every pixel opaque. */
export function layStock(view: View, unit: number, look: FillLook, store: PixelStore): Uint8ClampedArray<ArrayBuffer> {
  const { stock = "cream", tint, wear = 0, seed = 1 } = look;
  const { width, height, scale } = view;
  const fine = scale * unit;
  const random = seeded(seed, 371);
  const face = store.stock[tint ? "poster" : stock];
  const marks = store.wear[(stock === "black" && !tint ? "black" : "poster") satisfies WearName];
  const base = rgbOf(tint ?? STOCKS[stock].paper);
  const out = new Uint8ClampedArray(width * height * 4);
  const tile = face?.tile;
  const shift = (size: number): number => random() * size;
  const [size, rows] = [face?.size ?? 1, face?.rows ?? 1];
  const [left, top] = [view.x / unit, view.y / unit];
  const step = 2 / fine;
  const u = along(width, left * 2 + shift(size), step, size, 4);
  const v = along(height, top * 2 + shift(rows), step, rows, size * 4);
  const inks = base.map((tone) => Float32Array.from({ length: 256 }, (_, grain) => (tint ? hardLight(tone / 255, grain / 255) * 255 : tile ? grain : tone)));
  const [red, green, blue] = inks as [Float32Array, Float32Array, Float32Array];
  // Up to life size a pixel of the tile is a pixel of ours or less. Beyond that read between them.
  const isClose = fine > 2.3;
  const relief = face?.relief;
  const waves = relief ? coarse(width, height, Math.max(4, Math.round(8 * fine)), (x, y) => (soft(relief, size, rows, (x / fine) * 0.037 + 90, (y / fine) * 0.037 + 40) - 0.5) * 0.066) : null;
  const rubbed = marks && wear > 0 ? marks : null;
  const m = rubbed?.size ?? 1;
  const wu = along(width, left * 2 + shift(m), step, m, 1);
  const wv = along(height, top * 2 + shift(m), step, m, m);
  // A finer layer keeps the grain crisp where the picture is much larger than the baked sheet.
  const crisp = clamp((fine - 2) / 4, 0, 1) * 0.12;
  const du = along(width, left * 5.7 + shift(size), 5.7 / fine, size, 1);
  const dv = along(height, top * 5.7 + shift(rows), 5.7 / fine, rows, size);

  for (let y = 0, i = 0; y < height; y++) {
    const [a, b, t] = [v.low[y] as number, v.high[y] as number, v.part[y] as number];
    const [wa, wb, wt] = [wv.low[y] as number, wv.high[y] as number, wv.part[y] as number];
    const detail = dv.low[y] as number;
    for (let x = 0; x < width; x++, i += 4) {
      let [r, g, k] = [red[0] as number, green[0] as number, blue[0] as number];
      if (tile) {
        const l = u.low[x] as number;
        if (isClose) {
          const h = u.high[x] as number;
          const s = u.part[x] as number;
          const [p, q, n, o] = [(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t];
          r = red[((tile[a + l] as number) * p + (tile[a + h] as number) * q + (tile[b + l] as number) * n + (tile[b + h] as number) * o + 0.5) | 0] as number;
          g = green[((tile[a + l + 1] as number) * p + (tile[a + h + 1] as number) * q + (tile[b + l + 1] as number) * n + (tile[b + h + 1] as number) * o + 0.5) | 0] as number;
          k = blue[((tile[a + l + 2] as number) * p + (tile[a + h + 2] as number) * q + (tile[b + l + 2] as number) * n + (tile[b + h + 2] as number) * o + 0.5) | 0] as number;
        } else {
          r = red[tile[a + l] as number] as number;
          g = green[tile[a + l + 1] as number] as number;
          k = blue[tile[a + l + 2] as number] as number;
        }
      }
      if (rubbed) {
        const l = wu.low[x] as number;
        let mark = rubbed.marks[wa + l] as number;
        if (isClose) {
          const h = wu.high[x] as number;
          const s = wu.part[x] as number;
          mark = (mark * (1 - s) + (rubbed.marks[wa + h] as number) * s) * (1 - wt) + ((rubbed.marks[wb + l] as number) * (1 - s) + (rubbed.marks[wb + h] as number) * s) * wt;
        }
        const push = (mark - 127.5) * wear;
        if (push > 2) { const keep = 1 - push / 127.5; r = 255 - (255 - r) * keep; g = 255 - (255 - g) * keep; k = 255 - (255 - k) * keep; }
        else if (push < -2) { const keep = 1 + push / 127.5; r *= keep; g *= keep; k *= keep; }
      }
      let light = waves ? 1 + waves(x, y) : 1;
      if (crisp > 0 && relief) light += ((relief[detail + (du.low[x] as number)] as number) / 255 - 0.5) * crisp;
      out[i] = r * light;
      out[i + 1] = g * light;
      out[i + 2] = k * light;
      out[i + 3] = 255;
    }
  }
  return out;
}
