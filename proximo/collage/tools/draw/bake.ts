/** Makes every paper stock from nothing: `npx tsx collage/tools/draw/bake.ts [name ...]`. Same files every time. */
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { Field } from "./field";
import { black, cream, kraft, news, poster } from "./fibre-stocks";
import type { Baked } from "./fibre-stocks";

const OUT = process.env["DRAW_OUT"] ?? join(process.cwd(), "public/collage/stock");
const SIZE = 512;
const MAKERS: Record<string, (size: number) => Baked> = { cream, news, black, kraft, poster };

const byte = (value: number): number => Math.max(0, Math.min(255, Math.round(value * 255)));

/** Tone in the upper half, relief in the lower half. 128 is neutral in both. */
async function writeMaps(name: string, { height, tone }: Baked): Promise<void> {
  const { size } = height;
  const pixels = Buffer.alloc(size * size * 2);
  const put = (field: Field, offset: number): void => {
    const flat = field.copy().normal();
    flat.data.forEach((value, i) => { pixels[offset + i] = byte(0.5 + value * 0.125); });
  };
  put(tone, 0);
  put(height, size * size);
  await sharp(pixels, { raw: { width: size, height: size * 2, channels: 1 } }).webp({ quality: 26, effort: 6 }).toFile(join(OUT, `${name}-map.webp`));
}

async function writeTile(name: string, { colour }: Baked): Promise<void> {
  if (!colour) return;
  const { size } = colour.r;
  const pixels = Buffer.alloc(size * size * 3);
  [colour.r, colour.g, colour.b].forEach((field, channel) => field.data.forEach((value, i) => { pixels[i * 3 + channel] = byte(value); }));
  await sharp(pixels, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 46, effort: 6 }).toFile(join(OUT, `${name}.webp`));
}

async function main(wanted: readonly string[]): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  let total = 0;
  for (const [name, make] of Object.entries(MAKERS)) {
    if (wanted.length && !wanted.includes(name)) continue;
    const started = performance.now();
    const baked = make(SIZE);
    await writeMaps(name, baked);
    await writeTile(name, baked);
    const [map, tile] = [`${name}-map.webp`, `${name}.webp`].map((file) => statSync(join(OUT, file)).size) as [number, number];
    total += map + tile;
    process.stdout.write(`${name.padEnd(8)} map ${(map / 1024).toFixed(1)} KB, tile ${(tile / 1024).toFixed(1)} KB, ${Math.round(performance.now() - started)} ms\n`);
  }
  process.stdout.write(`total ${(total / 1024).toFixed(0)} KB\n`);
}

void main(process.argv.slice(2));
