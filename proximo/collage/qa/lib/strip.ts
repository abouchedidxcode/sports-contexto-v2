import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { FPS, ffmpeg, type Slot } from "./film";
import { grid, type Cell } from "./picture";

/** Everything a film's folder remembers about it, written next to the film as `<name>.json`. */
export interface FilmNote {
  film: string;
  /** Milliseconds since the epoch of the first picture. */
  from: number;
  seconds: number;
  moments: { name: string; seconds: number }[];
  /** One entry a sixtieth: true where the browser drew a new picture. */
  fresh: string;
  device: { width: number; height: number; scale: number };
  caption: string;
}

export const packed = (slots: readonly Slot[]): string => slots.map((slot) => (slot.fresh ? "1" : "0")).join("");

/** Pictures out of a finished film. `every` 1 is every sixtieth of a second. */
export async function pull(film: string, start: number, count: number, every = 1, crop: string | null = null): Promise<Buffer[]> {
  const folder = mkdtempSync(path.join(os.tmpdir(), "bench-strip-"));
  try {
    const filters = [`select='not(mod(n,${every}))'`, ...(crop ? [`crop=${crop}`] : []), "scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int", "format=rgb24"];
    await ffmpeg(["-ss", Math.max(0, start).toFixed(4), "-i", film, "-vf", filters.join(","), "-fps_mode", "passthrough", "-frames:v", String(count), path.join(folder, "%05d.png")]);
    return readdirSync(folder).sort().map((name) => readFileSync(path.join(folder, name)));
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

export interface StripOptions { start: number; seconds: number; every?: number; columns?: number; cellWidth?: number; crop?: string | null; title: string }

/**
 * Every picture of a second or two, side by side. A red label is a sixtieth for which the browser had no new picture: either nothing moved, or it was
 * late. The moments of the take are written where they happened.
 */
export async function strip(note: FilmNote, out: string, { start, seconds, every = 1, columns = 12, cellWidth = 200, crop = null, title }: StripOptions): Promise<void> {
  const first = Math.max(0, Math.round(start * FPS));
  const count = Math.max(1, Math.round((seconds * FPS) / every));
  const pictures = await pull(note.film, first / FPS, count, every, crop);
  const cells: Cell[] = pictures.map((picture, index) => {
    const slot = first + index * every;
    const time = slot / FPS;
    const here = note.moments.filter((moment) => moment.seconds >= time - 0.5 / FPS && moment.seconds < time + (every - 0.5) / FPS).map((moment) => moment.name.replace(/^(r\d+|cover|final)\.(beat\.)?/, ""));
    return { picture, label: `${(time - start).toFixed(3)}${here.length ? ` ${[...new Set(here)].join(" ")}` : ""}`, warn: !note.fresh.slice(slot, slot + every).includes("1") };
  });
  await grid(cells, out, { columns, cellWidth, title, foot: `${note.caption} · every ${every === 1 ? "picture" : `${every} pictures`} of ${seconds.toFixed(2)} s from ${start.toFixed(2)} s · red: no new picture was drawn` });
}

/** One picture for each named time. */
export async function sheet(note: FilmNote, out: string, moments: readonly { name: string; seconds: number }[], title: string, cellWidth = 300, columns = 6): Promise<void> {
  const cells: Cell[] = [];
  for (const moment of moments) {
    const [picture] = await pull(note.film, Math.min(moment.seconds, note.seconds - 0.05), 1);
    if (picture) cells.push({ picture, label: `${moment.seconds.toFixed(1)}s ${moment.name}` });
  }
  if (cells.length > 0) await grid(cells, out, { columns, cellWidth, title, foot: note.caption });
}
