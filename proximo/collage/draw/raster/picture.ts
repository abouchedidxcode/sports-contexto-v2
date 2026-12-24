import type { View } from "./plane";
import { softened } from "./plane";

/** Finished pixels: red, green, blue, alpha, not premultiplied. Fits `new ImageData(data, width, height)` and a three.js `DataTexture`. */
export interface Picture extends View { readonly data: Uint8ClampedArray<ArrayBuffer> }

export type Rgb = readonly [number, number, number];

/** `#rrggbb` to 0..255. */
export const rgbOf = (colour: string): Rgb => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as unknown as Rgb;

/** Stock as pixels, repeating. Relief and tone come from the map, 0.5 is neutral. */
export interface StockPixels {
  readonly size: number;
  readonly rows: number;
  /** Finished sheet, RGBA. */
  readonly tile?: Uint8ClampedArray;
  readonly tone?: Uint8Array;
  readonly relief?: Uint8Array;
}

/** The photographers' blend that keeps middle grey untouched, both 0 to 1. */
export const hardLight = (base: number, top: number): number => (top <= 0.5 ? 2 * base * top : 1 - 2 * (1 - base) * (1 - top));

/** Adds the shadow a piece throws on the table: a tight dark one where it touches, a soft one that grows with `lift`. Light from the upper left. */
export function withShadow(picture: Picture, lift: number, strength = 1): Picture {
  if (lift <= 0) return picture;
  const { width, height, scale, data } = picture;
  const alpha = new Float32Array(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = (data[i * 4 + 3] as number) / 255;
  const casts = [
    { x: 0.35 + lift * 0.35, y: 0.7 + lift * 0.55, blur: 0.65 + lift * 0.5, dark: 0.55 },
    { x: 0.9 + lift * 1.5, y: 1.4 + lift * 2.6, blur: 2 + lift * 2.5, dark: 0.3 },
  ].map(({ x, y, blur, dark }) => ({ plane: softened(alpha, width, height, blur * scale), dx: Math.round(x * scale), dy: Math.round(y * scale), dark: dark * strength }));
  const out = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const own = alpha[i] as number;
    if (own >= 1) continue;
    let light = 1;
    for (const { plane, dx, dy, dark } of casts) if (x >= dx && y >= dy) light *= 1 - (plane[(y - dy) * width + x - dx] as number) * dark;
    const shade = 1 - light;
    const total = own + shade * (1 - own);
    if (total <= 0) continue;
    const share = own / total;
    out[i * 4] = (data[i * 4] as number) * share + 16 * (1 - share);
    out[i * 4 + 1] = (data[i * 4 + 1] as number) * share + 10 * (1 - share);
    out[i * 4 + 2] = (data[i * 4 + 2] as number) * share + 6 * (1 - share);
    out[i * 4 + 3] = total * 255;
  }
  return { ...picture, data: out };
}
