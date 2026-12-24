import { spawn } from "node:child_process";
import { closeSync, openSync, readSync, rmSync } from "node:fs";
import type { Frame, Slate } from "./recorder";
import { onsets, spliced, writeWav, type Tape } from "./sound";

export const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
export const FPS = 60;

export function ffmpeg(args: string[], input?: (write: (chunk: Buffer) => Promise<void>) => Promise<void>): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, ["-hide_banner", "-nostats", "-y", ...args], { stdio: [input ? "pipe" : "ignore", "ignore", "pipe"] });
    let told = "";
    child.stderr?.on("data", (chunk: Buffer) => { told = (told + chunk.toString()).slice(-200_000); });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(told) : reject(new Error(`ffmpeg: ${told.slice(-1200)}`))));
    if (input && child.stdin) {
      const pipe = child.stdin;
      pipe.on("error", () => undefined);
      void input((chunk) => new Promise((next) => { if (pipe.write(chunk)) next(); else pipe.once("drain", next); })).then(() => pipe.end(), reject);
    }
  });
}

/** What one sixtieth of the film shows: which drawn picture, and whether it is new. */
export interface Slot { frame: number; fresh: boolean }

/**
 * Puts every drawn picture on the nearest sixtieth. Two on the same one move apart if there is a free place beside them, because the camera's own
 * clock trembles by a millisecond or two. Empty sixtieths repeat the picture before, exactly as a screen would have.
 */
export function layOut(frames: readonly Frame[], from: number, to: number): { slots: Slot[]; dropped: number } {
  const count = Math.max(1, Math.round(((to - from) / 1000) * FPS));
  const placed = new Array<number>(count).fill(-1);
  let before = 0;
  let dropped = 0;
  frames.forEach(({ at }, index) => {
    if (at <= from) { before = index; return; }
    const place = Math.round(((at - from) / 1000) * FPS);
    if (place >= count) return;
    if (placed[place] === -1) placed[place] = index;
    else if (place > 0 && placed[place - 1] === -1) { placed[place - 1] = placed[place] as number; placed[place] = index; }
    else if (place + 1 < count) { if (placed[place + 1] !== -1) dropped += 1; placed[place + 1] = index; }
    else dropped += 1;
  });
  let current = before;
  return { dropped, slots: placed.map((index) => { const fresh = index >= 0; if (fresh) current = index; return { frame: current, fresh }; }) };
}

/** JPEG pictures are full range BT.601, film is limited range BT.709. Without this every colour shifts a little. */
export const COLOURS = "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p";
export const TAGS = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];

export interface Sync { clicks: number; offsetsMs: number[]; shiftMs: number; spreadMs: number }

/** How late the camera and the microphone are against each other, from the slate. Positive: the sound came later than its flash. */
export function syncOf(frames: readonly Frame[], brightness: ReadonlyMap<number, number>, tapes: readonly Tape[], slates: readonly Slate[]): Sync | null {
  const tape = tapes[tapes.length - 1];
  if (!tape || slates.length === 0 || !slates.every((slate) => slate.clicked)) return null;
  const clicks = onsets(tape, 0.3, 150);
  const offsets = slates.flatMap(({ at }) => {
    const flash = frames.findIndex((frame, index) => frame.at >= at - 20 && frame.at < at + 300 && (brightness.get(index) ?? 0) > 200);
    const click = clicks.find((time) => time >= at - 60 && time < at + 300);
    return flash >= 0 && click !== undefined ? [click - (frames[flash] as Frame).at] : [];
  });
  if (offsets.length === 0) return null;
  const sorted = [...offsets].sort((one, two) => one - two);
  const middle = sorted[Math.floor(sorted.length / 2)] as number;
  return { clicks: offsets.length, offsetsMs: offsets.map((offset) => Number(offset.toFixed(1))), shiftMs: Number((-middle).toFixed(1)), spreadMs: Number(((sorted[sorted.length - 1] as number) - (sorted[0] as number)).toFixed(1)) };
}

export interface FilmOptions { pictures: string; frames: readonly Frame[]; from: number; to: number; tapes: readonly Tape[]; shiftMs: number; out: string; note: string; width: number; height: number }
export interface Film { seconds: number; slots: Slot[]; dropped: number; fresh: number; hasSound: boolean }

/** Joins pictures and sound into one MP4 at a constant sixty pictures a second and full size. */
export async function makeFilm({ pictures, frames, from, to, tapes, shiftMs, out, note, width, height }: FilmOptions): Promise<Film> {
  const { slots, dropped } = layOut(frames, from, to);
  const seconds = slots.length / FPS;
  const sound = spliced(tapes, from, seconds, shiftMs);
  const wav = `${out}.wav`;
  if (sound) writeWav(wav, sound);
  const file = openSync(pictures, "r");
  const even = (size: number): number => size - (size % 2);
  try {
    await ffmpeg([
      "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0", ...(sound ? ["-i", wav] : []),
      "-vf", `scale=${even(width)}:${even(height)}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${even(width)}:${even(height)}:-1:-1,${COLOURS}`,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-r", String(FPS), ...TAGS,
      ...(sound ? ["-c:a", "aac", "-b:a", "256k", "-map", "0:v", "-map", "1:a"] : []), "-metadata", `comment=${note}`, "-movflags", "+faststart", out,
    ], async (write) => {
      let loaded = -1;
      let picture: Buffer = Buffer.alloc(0);
      for (const { frame } of slots) {
        if (frame !== loaded) { const { from: start, size } = frames[frame] as Frame; picture = Buffer.alloc(size); readSync(file, picture, 0, size, start); loaded = frame; }
        await write(picture);
      }
    });
  } finally { closeSync(file); if (sound) rmSync(wav, { force: true }); }
  return { seconds, slots, dropped, fresh: slots.filter((slot) => slot.fresh).length, hasSound: sound !== null };
}

/** The same film four times slower: every picture is held four times as long, nothing is invented in between. The sound is stretched without changing its pitch. */
export async function slowed(film: string, out: string, start: number, seconds: number, hasSound: boolean): Promise<void> {
  await ffmpeg([
    "-ss", start.toFixed(4), "-t", seconds.toFixed(4), "-i", film, "-vf", "setpts=4*PTS", "-r", String(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", ...TAGS,
    ...(hasSound ? ["-af", "atempo=0.5,atempo=0.5", "-c:a", "aac", "-b:a", "192k"] : ["-an"]), "-movflags", "+faststart", out,
  ]);
}

/** A piece of a film at real speed. */
export async function cutOut(film: string, out: string, start: number, seconds: number): Promise<void> {
  await ffmpeg(["-ss", start.toFixed(4), "-t", seconds.toFixed(4), "-i", film, "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", ...TAGS, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out]);
}
