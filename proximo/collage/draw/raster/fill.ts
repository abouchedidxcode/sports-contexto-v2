import { clamp, ramp, seeded, wander2 } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { STOCKS, TOOTH } from "../stock/stocks";
import type { StockName, WearName } from "../stock/stocks";
import { coarse, soft } from "./grain";
import { hardLight, rgbOf } from "./picture";
import type { View } from "./plane";
import { pulpOf } from "./pulp";
import { rubWear } from "./wear";
import type { WearMarks } from "./wear";

export interface FillLook {
  stock?: StockName;
  /** Printed in this colour instead of the paper's own. */
  tint?: string;
  /** How thin the ink of a `tint` was rolled on, 0 to 1: paper shows through in a fine net, more in some places than in others. */
  thin?: number;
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

/**
 * Presses the tooth into finished pixels, as `hard-light` would: dark specks on pale paper, pale ones on black.
 * Beyond life size finer layers of the same tooth are added, so a close-up never turns soft. `much` 1 is what paper has.
 */
export function biteInto(data: Uint8ClampedArray, view: View, unit: number, tooth: WearMarks | undefined, seed: Seed, much = 1): void {
  if (!tooth) return;
  const { width, height } = view;
  const { size, marks } = tooth;
  const fine = view.scale * unit;
  const random = seeded(seed, 397);
  const own = size / TOOTH.span;
  const close = fine / own;
  const layers = (close <= 1.2 ? [[own, 1]] : close <= 2.2 ? [[own, 1], [fine, 1.3]] : [[own, 0.9], [own * Math.sqrt(close), 0.85], [fine, 0.8]]) as [number, number][];
  const grains = layers.map(([density, share]) => {
    const [across, down] = [random() * size, random() * size];
    const isSoft = fine / density > 1.25;
    // At life size a grain is a pixel: whole steps keep it sharp.
    const start = (from: number, off: number): number => (isSoft ? (from / unit) * density + off : Math.round((from / unit) * density + off));
    return { share: (share * much) / 127.5, isSoft, x: stepsOf(width, start(view.x, across), density / fine, size, 1), y: stepsOf(height, start(view.y, down), density / fine, size, size) };
  });
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    let bite = 0;
    for (const { share, isSoft, x: across, y: down } of grains) {
      const [row, column] = [down.low[y] as number, across.low[x] as number];
      let grain = marks[row + column] as number;
      if (isSoft) {
        const [right, below] = [across.part[x] as number, down.part[y] as number];
        const other = across.high[x] as number;
        const lower = down.high[y] as number;
        grain = (grain * (1 - right) + (marks[row + other] as number) * right) * (1 - below) + ((marks[lower + column] as number) * (1 - right) + (marks[lower + other] as number) * right) * below;
      }
      bite += (grain - 128) * share;
    }
    for (let channel = i; channel < i + 3; channel++) {
      const tone = data[channel] as number;
      data[channel] = tone + (bite > 0 ? 255 - tone : tone) * bite;
    }
  }
}

const BARE = rgbOf("#efe4cb");

/** Takes ink off a printed sheet where the roller ran dry. */
function thinOut(data: Uint8ClampedArray, view: View, unit: number, store: PixelStore, seed: Seed, thin: number): void {
  const { width, height } = view;
  const fine = view.scale * unit;
  const [left, top, step] = [view.x / unit, view.y / unit, 1 / fine];
  const { near, far, grain } = pulpOf(store, seed);
  const luck = wander2(seed, 409);
  const patch = coarse(width, height, Math.max(4, Math.round(9 * fine)), (x, y) => clamp(thin * (1 + 0.75 * luck((left + x / fine) / 44, (top + y / fine) / 44)), 0, 1));
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
    const much = patch(x, y);
    if (much < 0.04) continue;
    const [cssX, cssY] = [left + (x + 0.5) * step, top + (y + 0.5) * step];
    // Ink holds on to the high fibres and breaks up along a net of hollows between them.
    const net = 1 - Math.abs(far(cssX * 0.72, cssY * 0.72)) * 1.5;
    const bare = ramp(1.12, 1.75, net * 0.55 + near(cssX * 1.3 + 9, cssY * 1.3 + 5) * 0.34 + grain(cssX, cssY) * 0.12 + much * 1.35) * 0.72;
    if (bare > 0) for (let channel = 0; channel < 3; channel++) data[i + channel] = (data[i + channel] as number) * (1 - bare) + (BARE[channel] as number) * bare;
  }
}

/** Covers a window with paper: grain, print, wear, and the slight waves no sheet is free of. RGBA, every pixel opaque. */
export function layStock(view: View, unit: number, look: FillLook, store: PixelStore): Uint8ClampedArray<ArrayBuffer> {
  const { stock = "cream", tint, thin = 0, wear = 0, wide = false, seed = 1 } = look;
  const { width, height, scale } = view;
  const fine = scale * unit;
  const random = seeded(seed, 371);
  const name: StockName = tint ? "poster" : stock;
  const face = store.stock[name];
  const base = rgbOf(tint ?? STOCKS[stock].paper);
  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  const { size, rows, tile, relief } = face ?? { size: 1, rows: 1 };
  const density = size / STOCKS[name].span;
  const [left, top] = [view.x / unit, view.y / unit];
  const place = [random() * size, random() * rows] as const;
  if (tile) {
    const inks = base.map((tone) => Float32Array.from({ length: 256 }, (_, grain) => (tint ? hardLight(tone / 255, grain / 255) * 255 : grain)));
    const isClose = fine > density * 1.15;
    const from = (at: number, off: number): number => (isClose ? at * density + off : Math.round(at * density + off));
    // Up to life size a pixel of the tile is a pixel of ours or less. Beyond that read between them.
    layTile(out, width, height, tile, stepsOf(width, from(left, place[0]), density / fine, size, 4), stepsOf(height, from(top, place[1]), density / fine, rows, size * 4), inks, isClose);
  } else for (let i = 0; i < out.length; i++) if (i % 4 < 3) out[i] = base[i % 4] as number;

  if (relief) {
    const waves = coarse(width, height, Math.max(4, Math.round(8 * fine)), (x, y) => 1 + (soft(relief, size, rows, (x / fine) * 0.037 + 90, (y / fine) * 0.037 + 40) - 0.5) * 0.022);
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) {
      const light = waves(x, y);
      for (let channel = i; channel < i + 3; channel++) out[channel] = (out[channel] as number) * light;
    }
  }
  if (tint && thin > 0) thinOut(out, view, unit, store, seed, thin);
  biteInto(out, view, unit, store.tooth, seed);
  const wearName: WearName = stock === "black" && !tint ? "black" : "poster";
  const worn = store.wear[wearName];
  if (worn && wear > 0) rubWear(out, view, unit, worn, { name: wearName, strength: wear, wide, seed });
  return out;
}
