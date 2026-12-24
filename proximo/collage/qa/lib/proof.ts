import { spawn } from "node:child_process";
import { FFMPEG, FPS } from "./film";
import { onsets } from "./sound";

/** Raw bytes ffmpeg decodes from a finished film. */
function decode(args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, ["-hide_banner", "-loglevel", "error", ...args, "pipe:1"], { stdio: ["ignore", "pipe", "pipe"] });
    const parts: Buffer[] = [];
    let told = "";
    child.stdout.on("data", (part: Buffer) => parts.push(part));
    child.stderr.on("data", (part: Buffer) => { told += part.toString(); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(Buffer.concat(parts)) : reject(new Error(told))));
  });
}

/** Every picture of a film as a small grey square, one after the other. */
export async function thumbnails(film: string, size: number, crop?: string): Promise<Buffer[]> {
  const raw = await decode(["-i", film, "-vf", `${crop ? `crop=${crop},` : ""}scale=${size}:${size}:flags=area,format=gray`, "-fps_mode", "passthrough", "-f", "rawvideo"]);
  return Array.from({ length: Math.floor(raw.length / (size * size)) }, (_, index) => raw.subarray(index * size * size, (index + 1) * size * size));
}

export async function heard(film: string): Promise<{ rate: number; samples: Int16Array }> {
  const raw = await decode(["-i", film, "-vn", "-ac", "1", "-ar", "48000", "-f", "s16le"]);
  return { rate: 48_000, samples: new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2)) };
}

export interface Proof { pairs: { flashMs: number; clickMs: number; apartMs: number }[]; worstMs: number; inSync: boolean }

/** Reads flashes and clicks back out of a finished film and says how far apart each pair is. One frame is 16.7 ms. */
export async function proveSync(film: string): Promise<Proof | null> {
  const light = (await thumbnails(film, 4)).map((picture) => picture.reduce((sum, value) => sum + value, 0) / picture.length);
  const flashes = light.flatMap((value, index) => (value > 200 && (light[index - 1] ?? 0) <= 200 ? [(index / FPS) * 1000] : []));
  const sound = await heard(film).catch(() => null);
  if (!sound || flashes.length === 0) return null;
  const clicks = onsets({ start: 0, rate: sound.rate, channels: 1, samples: sound.samples }, 0.25, 120);
  const pairs = flashes.flatMap((flashMs) => {
    const clickMs = [...clicks].sort((one, two) => Math.abs(one - flashMs) - Math.abs(two - flashMs))[0];
    return clickMs === undefined || Math.abs(clickMs - flashMs) > 300 ? [] : [{ flashMs: Number(flashMs.toFixed(1)), clickMs: Number(clickMs.toFixed(1)), apartMs: Number((clickMs - flashMs).toFixed(1)) }];
  });
  if (pairs.length === 0) return null;
  const worstMs = Math.max(...pairs.map((pair) => Math.abs(pair.apartMs)));
  return { pairs, worstMs, inSync: pairs.length === flashes.length && worstMs <= 1000 / FPS + 0.05 };
}
