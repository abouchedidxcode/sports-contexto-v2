import type { StockPixels } from "../raster/picture";
import type { WearMarks } from "../raster/wear";
import { STOCKS, TOOTH, WEAR } from "./stocks";
import type { StockName, WearName } from "./stocks";

/** Baked paper as numbers, for everything that prints pixel by pixel. */
export interface PixelStore {
  readonly stock: Readonly<Partial<Record<StockName, StockPixels>>>;
  /** Folds and scratches, one channel, 128 is untouched. */
  readonly wear: Readonly<Partial<Record<WearName, WearMarks>>>;
  /** The fine tooth every paper gets on top, one channel, 128 is neutral. */
  readonly tooth?: WearMarks;
}

export interface Decoded { readonly data: Uint8ClampedArray | Uint8Array; readonly width: number; readonly height: number }
export type Decode = (path: string) => Promise<Decoded>;

/** Reads a file of this site into pixels. Only same-origin files, no `blob:` addresses. */
export const decodeImage: Decode = async (path) => {
  const picture = new Image();
  picture.src = path;
  await picture.decode();
  const canvas = document.createElement("canvas");
  canvas.width = picture.naturalWidth;
  canvas.height = picture.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas to read paper with");
  context.drawImage(picture, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
};

const single = ({ data }: Decoded, from: number, count: number): Uint8Array => {
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) out[i] = data[(from + i) * 4] as number;
  return out;
};

async function sheetOf(name: StockName, decode: Decode): Promise<StockPixels> {
  const { size, rows, tile, map } = STOCKS[name];
  const [sheet, maps] = await Promise.all([decode(tile), decode(map)]);
  return { size, rows, tile: new Uint8ClampedArray(sheet.data), tone: single(maps, 0, size * rows), relief: single(maps, size * rows, size * rows) };
}

const held = new Map<string, Promise<unknown>>();
const once = <T>(key: string, make: () => Promise<T>): Promise<T> => {
  let made = held.get(key) as Promise<T> | undefined;
  if (!made) { made = make(); held.set(key, made); made.catch(() => held.delete(key)); }
  return made;
};

const planeOf = (key: string, path: string, decode: Decode): Promise<WearMarks> => once(key, async () => {
  const picture = await decode(path);
  return { size: picture.width, marks: single(picture, 0, picture.width * picture.height) };
});

/** Loads and decodes what you name, and the tooth. Asking twice costs nothing. Pass `decode` outside a browser. */
export async function loadPixels(stocks: readonly StockName[] = ["cream", "poster", "core"], wear: readonly WearName[] = ["poster"], decode: Decode = decodeImage): Promise<PixelStore> {
  const [sheets, marks, tooth] = await Promise.all([
    Promise.all(stocks.map(async (name) => [name, await once(`stock ${name}`, () => sheetOf(name, decode))] as const)),
    Promise.all(wear.map(async (name) => [name, await planeOf(`wear ${name}`, WEAR[name].tile, decode)] as const)),
    planeOf("tooth", TOOTH.tile, decode),
  ]);
  return { stock: Object.fromEntries(sheets), wear: Object.fromEntries(marks), tooth };
}
