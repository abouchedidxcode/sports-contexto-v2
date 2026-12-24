import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { ART, boundsOf, dotThreshold, loadPixels, paperStyle, printArt, printInk, printPaper, printTape, scribble, sheet, STOCKS, tape } from "@/collage/draw";
import type { Decode, PixelStore, StockName } from "@/collage/draw";
import { COVER_PALETTE } from "@/collage/contract/palettes";

const PUBLIC = join(process.cwd(), "public");
const decode: Decode = async (path) => {
  const { data, info } = await sharp(readFileSync(join(PUBLIC, path))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};
const names = Object.keys(STOCKS) as StockName[];
let store: PixelStore;
beforeAll(async () => { store = await loadPixels(names, ["black", "poster"], decode); });

/** The eye finds a seam where a whole column is brighter than the next one. No step over the border may stand out from the steps inside, in levels of 255. */
function hasSeam(plane: (x: number, y: number) => number, width: number, height: number): boolean {
  const step = (from: number, to: number): number => { let sum = 0; for (let y = 0; y < height; y++) sum += plane(to, y) - plane(from, y); return Math.abs(sum / height); };
  const inside = Array.from({ length: width - 1 }, (_, x) => step(x, x + 1));
  return step(width - 1, 0) > Math.max(0.6, Math.max(...inside) * 1.3);
}

describe("baked paper", () => {
  it("stays small enough for a phone", () => {
    const folder = join(PUBLIC, "collage/stock");
    expect(readdirSync(folder).reduce((sum, file) => sum + statSync(join(folder, file)).size, 0)).toBeLessThan(700 * 1024);
  });

  it("repeats without a seam", () => {
    for (const name of names) {
      const { tile, size, rows } = store.stock[name] as { tile: Uint8ClampedArray; size: number; rows: number };
      expect(hasSeam((x, y) => tile[(y * size + x) * 4] as number, size, rows), name).toBe(false);
      if (name !== "cardEdge") expect(hasSeam((x, y) => tile[(x * size + y) * 4] as number, rows, size), `${name} down`).toBe(false);
    }
    const { marks, size } = store.tooth as { marks: Uint8Array; size: number };
    expect(hasSeam((x, y) => marks[y * size + x] as number, size, size)).toBe(false);
  });

  it("reaches the page as files of this site only", () => {
    const style = paperStyle({ tint: "#1a7fc4", wear: true, wide: true, seed: 4 });
    for (const address of style.backgroundImage.split(", ")) expect(address).toMatch(/^url\(\/collage\/stock\/[a-z-]+\.webp\)$/);
  });
});

describe("printed pieces", () => {
  it("are the same for the same seed", () => {
    const print = (seed: string): Uint8ClampedArray => printPaper(sheet({ width: 70, height: 34, seed }), { tint: "#f2661f", wear: 1, folds: 2, seed }, 2, store).data;
    expect(Buffer.from(print("clue")).equals(Buffer.from(print("clue")))).toBe(true);
    expect(Buffer.from(print("clue")).equals(Buffer.from(print("hint")))).toBe(false);
  });

  it("leave tape see-through", () => {
    const { data, width, height } = printTape(tape({ length: 60, seed: 3 }), { seed: 3 }, 2, store);
    const middle = data[(Math.floor(height / 2) * width + Math.floor(width / 2)) * 4 + 3] as number;
    expect(middle).toBeGreaterThan(110);
    expect(middle).toBeLessThan(245);
  });

  it("know for every spot of ink when the pen came past", () => {
    const { data, time } = printInk(scribble(60, 40, { seed: 2 }), {}, 2, store);
    const moments = Array.from(time).filter((_, i) => (data[i * 4 + 3] as number) > 0);
    expect(Math.min(...moments)).toBeLessThan(12);
    expect(Math.max(...moments)).toBeGreaterThan(240);
  });

  it("keep a scribble in its box", () => {
    for (let seed = 0; seed < 12; seed++) {
      const box = boundsOf(...scribble(70, 50, { seed, width: 3 }).outlines);
      expect(box.x).toBeGreaterThan(-4);
      expect(box.x + box.width).toBeLessThan(74);
      expect(box.y + box.height).toBeLessThan(54);
    }
  });

  it("print every sticker with paper all round it", () => {
    const colours = { one: COVER_PALETTE.spot1, two: COVER_PALETTE.spot2, paper: COVER_PALETTE.cream };
    for (const [name, make] of Object.entries(ART)) {
      const { data, width, height } = printArt(make(), { colours, size: 24, lift: 0 }, 2, store);
      const isClear = (i: number): boolean => (data[i * 4 + 3] as number) < 40;
      expect(isClear(0) && isClear(width - 1) && isClear(width * height - 1), name).toBe(true);
      expect(Array.from({ length: width * height }, (_, i) => i).filter((i) => !isClear(i)).length / (width * height), name).toBeGreaterThan(0.2);
    }
  });
});

describe("halftone", () => {
  it("covers as much paper as the tone asks for", () => {
    for (const tone of [0.05, 0.2, 0.5, 0.8, 0.95]) {
      let ink = 0;
      for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) if (0.5 + 0.25 * (Math.cos((x / 200) * Math.PI * 2) + Math.cos((y / 200) * Math.PI * 2)) > dotThreshold(tone)) ink++;
      expect(Math.abs(ink / 40000 - tone)).toBeLessThan(0.02);
    }
  });
});
