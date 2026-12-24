import { writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";

/** One unbroken piece of the game's own sound. `start` is milliseconds since the epoch, samples are interleaved. */
export interface Tape { start: number; rate: number; channels: number; samples: Int16Array }

interface Deck {
  origin: number;
  rate: number;
  channels: number;
  /** First sample, in the audio clock's milliseconds. */
  first: number;
  /** Audio clock to `performance.now()`: the quickest delivery seen. */
  offset: number;
  frames: number;
  chunks: Int16Array[];
  out: { context: BaseAudioContext; node: AudioNode } | null;
}
interface AudioChunk { timestamp: number; sampleRate: number; numberOfChannels: number; numberOfFrames: number; copyTo(into: Float32Array, options: { planeIndex: number; format: string }): void; close(): void }
declare global { interface Window { __deck?: Deck } }

/**
 * Runs in the page before anything else. Nothing is asked of the game until the first real touch or key, because sound cannot start before that and
 * asking early could make it start differently from how it does for a player.
 */
function listen(): void {
  if (window.__deck || window.top !== window) return;
  const deck: Deck = { origin: performance.timeOrigin, rate: 0, channels: 0, first: -1, offset: Number.POSITIVE_INFINITY, frames: 0, chunks: [], out: null };
  Object.defineProperty(window, "__deck", { value: deck });
  const make = AudioContext.prototype.createMediaStreamDestination;
  AudioContext.prototype.createMediaStreamDestination = function (this: AudioContext): MediaStreamAudioDestinationNode {
    const node = make.call(this);
    deck.out = { context: this, node };
    return node;
  };
  const Processor = (window as unknown as { MediaStreamTrackProcessor: new (options: { track: MediaStreamTrack; maxBufferSize: number }) => { readable: ReadableStream<AudioChunk> } }).MediaStreamTrackProcessor;
  const record = async (stream: MediaStream): Promise<void> => {
    const track = stream.getAudioTracks()[0];
    if (!track) return;
    const reader = new Processor({ track, maxBufferSize: 4000 }).readable.getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      const at = value.timestamp / 1000;
      if (deck.first < 0) { deck.first = at; deck.rate = value.sampleRate; deck.channels = value.numberOfChannels; }
      deck.offset = Math.min(deck.offset, performance.now() - at);
      /* A suspended game sends nothing for a while: keep the time with silence. */
      const missing = Math.round(((at - deck.first) / 1000) * deck.rate) - deck.frames;
      if (missing > deck.rate / 200) { deck.chunks.push(new Int16Array(missing * deck.channels)); deck.frames += missing; }
      const mixed = new Int16Array(value.numberOfFrames * deck.channels);
      const plane = new Float32Array(value.numberOfFrames);
      for (let channel = 0; channel < deck.channels; channel++) {
        value.copyTo(plane, { planeIndex: Math.min(channel, value.numberOfChannels - 1), format: "f32-planar" });
        for (let at2 = 0; at2 < plane.length; at2++) mixed[at2 * deck.channels + channel] = Math.max(-1, Math.min(1, plane[at2] ?? 0)) * 32767;
      }
      deck.frames += value.numberOfFrames;
      deck.chunks.push(mixed);
      value.close();
    }
  };
  const look = (): void => {
    const stream = window.__collage?.sound() ?? null;
    if (stream && stream.getAudioTracks().length > 0) { void record(stream); return; }
    setTimeout(look, 50);
  };
  const first = (): void => { window.removeEventListener("pointerdown", first, true); window.removeEventListener("keydown", first, true); look(); };
  window.addEventListener("pointerdown", first, true);
  window.addEventListener("keydown", first, true);
}

export const LISTENER = `(${listen.toString()})()`;

const PIECE = 4_000_000;

/** Takes the sound out of the page. Must run before a reload. */
export async function takeTape(page: Page): Promise<Tape | null> {
  const about = await page.evaluate(() => {
    const deck = window.__deck;
    if (!deck || deck.frames === 0) return null;
    const whole = new Int16Array(deck.frames * deck.channels);
    let at = 0;
    for (const chunk of deck.chunks) { whole.set(chunk, at); at += chunk.length; }
    deck.chunks = [whole];
    return { start: deck.origin + deck.first + deck.offset, rate: deck.rate, channels: deck.channels, bytes: whole.byteLength };
  }).catch(() => null);
  if (!about) return null;
  const bytes = Buffer.alloc(about.bytes);
  for (let from = 0; from < about.bytes; from += PIECE) {
    const piece = await page.evaluate(({ from: start, size }) => {
      const whole = window.__deck?.chunks[0];
      if (!whole) return "";
      const part = new Uint8Array(whole.buffer, start, Math.min(size, whole.byteLength - start));
      let text = "";
      for (let at = 0; at < part.length; at += 32_768) text += String.fromCharCode(...part.subarray(at, at + 32_768));
      return btoa(text);
    }, { from, size: PIECE });
    Buffer.from(piece, "base64").copy(bytes, from);
  }
  return { start: about.start, rate: about.rate, channels: about.channels, samples: new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2) };
}

/** Lays tapes on one time line that begins at `from`. */
export function spliced(tapes: readonly Tape[], from: number, seconds: number, shiftMs = 0): Tape | null {
  const [first] = tapes;
  if (!first) return null;
  const { rate, channels } = first;
  const samples = new Int16Array(Math.ceil(seconds * rate) * channels);
  for (const tape of tapes) {
    const at = Math.round(((tape.start + shiftMs - from) / 1000) * rate) * channels;
    const skip = Math.max(0, -at);
    const part = tape.samples.subarray(skip, skip + Math.max(0, samples.length - Math.max(0, at)));
    samples.set(part, Math.max(0, at));
  }
  return { start: from, rate, channels, samples };
}

export function writeWav(file: string, { samples, rate, channels }: Tape): void {
  const head = Buffer.alloc(44);
  const bytes = samples.byteLength;
  head.write("RIFF", 0); head.writeUInt32LE(36 + bytes, 4); head.write("WAVEfmt ", 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * channels * 2, 28); head.writeUInt16LE(channels * 2, 32); head.writeUInt16LE(16, 34); head.write("data", 36); head.writeUInt32LE(bytes, 40);
  writeFileSync(file, Buffer.concat([head, Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength)]));
}

/** Moments at which the sound suddenly gets loud, in milliseconds of the tape's own time. `quiet` is how long it must have been silent before. */
export function onsets({ samples, rate, channels, start }: Tape, level = 0.1, quiet = 60): number[] {
  const found: number[] = [];
  const needed = (quiet / 1000) * rate;
  let since = needed;
  for (let frame = 0; frame < samples.length / channels; frame++) {
    let loud = 0;
    for (let channel = 0; channel < channels; channel++) loud = Math.max(loud, Math.abs(samples[frame * channels + channel] ?? 0) / 32767);
    if (loud >= level) { if (since >= needed) found.push(start + (frame / rate) * 1000); since = 0; } else since += 1;
  }
  return found;
}

/** Loudness of a stretch in decibels below full scale. */
export function loudness({ samples, rate, channels, start }: Tape, from: number, to: number): number {
  const first = Math.max(0, Math.floor(((from - start) / 1000) * rate) * channels);
  const last = Math.min(samples.length, Math.ceil(((to - start) / 1000) * rate) * channels);
  let sum = 0;
  for (let at = first; at < last; at++) sum += ((samples[at] ?? 0) / 32767) ** 2;
  return last > first && sum > 0 ? 10 * Math.log10(sum / (last - first)) : -120;
}
