/**
 * Makes every paper stock from nothing. Same files every time.
 *   npx tsx collage/tools/draw/bake.ts [name ...]     into public/collage/stock, or into $DRAW_OUT
 */
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { Field } from "./field";
import { cardEdge, EDGE_ROWS, maple } from "./maple";
import { black, core, cream, kraft, news, poster } from "./papers";
import type { Baked } from "./pulp";
import { tooth } from "./tooth";
import { blackWear, posterWear } from "./wear";

const OUT = process.env["DRAW_OUT"] ?? join(process.cwd(), "public/collage/stock");
const SIZE = 512;
const MAP_QUALITY = 12;

/** Quiet papers need a higher quality: the encoder takes grain of one or two levels for nothing and wipes it out. */
const SHEETS: Record<string, { make: (size: number) => Baked; quality: number; rows?: number }> = {
  cream: { make: cream, quality: 88 },
  news: { make: news, quality: 88 },
  black: { make: black, quality: 88 },
  kraft: { make: kraft, quality: 86 },
  poster: { make: poster, quality: 89 },
  maple: { make: maple, quality: 86 },
  core: { make: core, quality: 72 },
  "card-edge": { make: cardEdge, quality: 82, rows: EDGE_ROWS },
};
const WEAR: Record<string, { make: (size: number) => Field; quality: number }> = {
  "black-wear": { make: blackWear, quality: 84 },
  "poster-wear": { make: posterWear, quality: 84 },
};

/** Side of the shared tooth in pixels, and how many steps of brightness one spread of it is worth. */
const TOOTH = { size: 256, steps: 1.6 };

const byte = (value: number): number => Math.max(0, Math.min(255, Math.round(value * 255)));
const kilo = (name: string): number => statSync(join(OUT, `${name}.webp`)).size / 1024;
const save = async (pixels: Buffer, width: number, height: number, channels: 1 | 3, name: string, quality: number): Promise<void> => {
  await sharp(pixels, { raw: { width, height, channels } }).webp({ quality, effort: 6 }).toFile(join(OUT, `${name}.webp`));
};

/** Tone in the upper half, relief in the lower half, 128 neutral, one standard deviation is 32 steps. */
async function writeMap(name: string, { height, tone }: Baked, rows: number): Promise<void> {
  const { size } = height;
  const pixels = Buffer.alloc(size * rows * 2);
  [tone, height].forEach((field, half) => {
    const even = field.copy().normal();
    for (let i = 0; i < size * rows; i++) pixels[half * size * rows + i] = byte(0.5 + (even.data[i] as number) * 0.125);
  });
  await save(pixels, size, rows * 2, 1, `${name}-map`, MAP_QUALITY);
}

async function writeTile(name: string, { colour }: Baked, rows: number, quality: number): Promise<void> {
  const { size } = colour.r;
  const pixels = Buffer.alloc(size * rows * 3);
  [colour.r, colour.g, colour.b].forEach((field, channel) => { for (let i = 0; i < size * rows; i++) pixels[i * 3 + channel] = byte(field.data[i] as number); });
  await save(pixels, size, rows, 3, name, quality);
}

/** 128 is untouched paper, lighter is rubbed off, darker is in shade: exactly what `hard-light` expects. */
async function writeWear(name: string, field: Field, quality: number): Promise<void> {
  const pixels = Buffer.alloc(field.size * field.size);
  field.data.forEach((value, i) => { pixels[i] = byte(0.5 + value * 0.5); });
  await save(pixels, field.size, field.size, 1, name, quality);
}

/** The one file without loss: a dozen shades of grey around 128. */
async function writeTooth(): Promise<void> {
  const field = tooth(TOOTH.size);
  const pixels = Buffer.from(Uint8Array.from(field.data, (value) => Math.round(128 + value * TOOTH.steps)));
  await sharp(pixels, { raw: { width: TOOTH.size, height: TOOTH.size, channels: 1 } }).webp({ lossless: true, effort: 6 }).toFile(join(OUT, "tooth.webp"));
}

async function main(wanted: readonly string[]): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const asked = (name: string): boolean => wanted.length === 0 || wanted.includes(name);
  const say = (name: string, sizes: string, started: number): void => { process.stdout.write(`${name.padEnd(12)}${sizes.padEnd(34)}${Math.round(performance.now() - started)} ms\n`); };
  for (const [name, { make, quality, rows = SIZE }] of Object.entries(SHEETS)) {
    if (!asked(name)) continue;
    const started = performance.now();
    const baked = make(SIZE);
    await writeTile(name, baked, rows, quality);
    await writeMap(name, baked, rows);
    say(name, `tile ${kilo(name).toFixed(1)} KB, map ${kilo(`${name}-map`).toFixed(1)} KB`, started);
  }
  for (const [name, { make, quality }] of Object.entries(WEAR)) {
    if (!asked(name)) continue;
    const started = performance.now();
    await writeWear(name, make(SIZE * 2), quality);
    say(name, `${kilo(name).toFixed(1)} KB`, started);
  }
  if (asked("tooth")) { const started = performance.now(); await writeTooth(); say("tooth", `${kilo("tooth").toFixed(1)} KB`, started); }
  const total = readdirSync(OUT).filter((file) => file.endsWith(".webp")).reduce((sum, file) => sum + statSync(join(OUT, file)).size, 0);
  process.stdout.write(`all files together ${(total / 1024).toFixed(0)} KB\n`);
}

void main(process.argv.slice(2));
