import { closeSync, openSync, readSync } from "node:fs";
import sharp, { type OverlayOptions } from "sharp";
import type { Frame } from "./recorder";

/** Pictures of pictures: strips, contact sheets and boards. Labels sit beside a picture, never on it. */
export interface Cell { picture: Buffer | string; label: string; /** Shown in red: a repeated or late picture. */ warn?: boolean }
export interface GridOptions { columns: number; cellWidth: number; title?: string; foot?: string; gap?: number; background?: string; labels?: boolean }

const PAPER = "#1b1917";
const LABEL = 26;
const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const words = (text: string, width: number, height: number, size: number, colour: string): Buffer =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><text x="2" y="${Math.round(height * 0.72)}" font-family="Helvetica, Arial, sans-serif" font-size="${size}" fill="${colour}">${escaped(text)}</text></svg>`);

export function readFrames(file: string, wanted: readonly Frame[]): Buffer[] {
  const handle = openSync(file, "r");
  try {
    return wanted.map(({ from, size }) => { const picture = Buffer.alloc(size); readSync(handle, picture, 0, size, from); return picture; });
  } finally { closeSync(handle); }
}

/** 0 black to 255 white. */
export async function brightness(picture: Buffer): Promise<number> {
  const { channels } = await sharp(picture).stats();
  return channels.slice(0, 3).reduce((sum, channel) => sum + channel.mean, 0) / 3;
}

/** Every picture in one, in reading order. Returns the size it came out at. */
export async function grid(cells: readonly Cell[], out: string, { columns, cellWidth, title, foot, gap = 8, background = PAPER, labels = true }: GridOptions): Promise<{ width: number; height: number }> {
  const label = labels ? LABEL : 0;
  const pictures = await Promise.all(cells.map(async ({ picture }) => sharp(picture).resize({ width: cellWidth, kernel: "lanczos3" }).png().toBuffer({ resolveWithObject: true })));
  const tall = Math.max(...pictures.map(({ info }) => info.height), 1);
  const across = Math.min(columns, cells.length);
  const rows = Math.ceil(cells.length / columns);
  const head = title ? 44 : 0;
  /* A sheet with a single picture is still wide enough for its own title. */
  const width = Math.max(across * (cellWidth + gap) + gap, Math.ceil((title?.length ?? 0) * 11.5), Math.ceil((foot?.length ?? 0) * 7.6));
  const height = head + rows * (tall + label + gap) + gap + (foot ? 30 : 0);
  const layers: OverlayOptions[] = [];
  if (title) layers.push({ input: words(title, width - 2 * gap, 40, 22, "#efe6d2"), left: gap, top: 4 });
  if (foot) layers.push({ input: words(foot, width - 2 * gap, 26, 15, "#a79f8d"), left: gap, top: height - 30 });
  pictures.forEach(({ data }, index) => {
    const left = gap + (index % columns) * (cellWidth + gap);
    const top = head + gap + Math.floor(index / columns) * (tall + label + gap);
    const cell = cells[index] as Cell;
    layers.push({ input: data, left, top: top + label });
    if (labels) layers.push({ input: words(cell.label, cellWidth, label, 15, cell.warn ? "#ff6a5a" : "#efe6d2"), left, top });
  });
  await sharp({ create: { width, height, channels: 3, background } }).composite(layers).png({ compressionLevel: 8 }).toFile(out);
  return { width, height };
}

/** Pictures next to each other at one height, for comparing. */
export async function sideBySide(cells: readonly Cell[], out: string, height: number, title: string, foot: string): Promise<void> {
  const gap = 24;
  const pictures = await Promise.all(cells.map(({ picture }) => sharp(picture).resize({ height, kernel: "lanczos3" }).png().toBuffer({ resolveWithObject: true })));
  const width = pictures.reduce((sum, { info }) => sum + info.width + gap, gap);
  let left = gap;
  const layers: OverlayOptions[] = [{ input: words(title, width - 2 * gap, 40, 24, "#efe6d2"), left: gap, top: 8 }, { input: words(foot, width - 2 * gap, 28, 16, "#a79f8d"), left: gap, top: height + 96 }];
  pictures.forEach(({ data, info }, index) => {
    layers.push({ input: words((cells[index] as Cell).label, info.width, 30, 20, "#efe6d2"), left, top: 52 }, { input: data, left, top: 88 });
    left += info.width + gap;
  });
  await sharp({ create: { width, height: height + 132, channels: 3, background: PAPER } }).composite(layers).png({ compressionLevel: 8 }).toFile(out);
}
