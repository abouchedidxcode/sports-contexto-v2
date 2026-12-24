import { dice } from "../engine/chance";
import { createStudio, type Studio } from "../engine/studio";
import type { Heard } from "../music/band";
import type { Shelf } from "../shelf/shelf";

export const REEL_RATE = 48_000;
const TICK = 0.1;
const QUANTUM = 128;

/** Something that happens in a reel. `what` goes into the list of cues that is printed next to it. */
export interface Moment { at: number; what: string; run(studio: Studio): void }

/**
 * Runs the engine of the game faster than real time. The clock stops at every moment and every tick, the engine does what it would do live,
 * and the clock goes on. What comes out is what a player would hear, sample by sample.
 */
export async function renderReel(shelf: Shelf, seconds: number, moments: readonly Moment[], seed = 7, heard?: Heard): Promise<AudioBuffer> {
  await shelf.all;
  const context = new OfflineAudioContext(2, Math.round(seconds * REEL_RATE), REEL_RATE);
  const studio = createStudio(context, shelf, dice(seed), heard);
  studio.desk.out.connect(context.destination);

  const last = Math.floor((seconds * REEL_RATE) / QUANTUM) - 1;
  const stops = new Map<number, Moment[]>();
  const stopAt = (at: number): Moment[] => {
    const frame = Math.min(last, Math.round((at * REEL_RATE) / QUANTUM));
    const known = stops.get(frame) ?? [];
    stops.set(frame, known);
    return known;
  };
  for (let at = 0; at < seconds; at += TICK) stopAt(at);
  for (const moment of moments) if (moment.at < seconds) stopAt(moment.at).push(moment);

  for (const [frame, list] of stops) {
    const act = (): void => { for (const moment of list) moment.run(studio); studio.tick(); };
    if (frame === 0) act();
    else void context.suspend((frame * QUANTUM) / REEL_RATE).then(() => { act(); return context.resume(); });
  }
  return context.startRendering();
}

/** Two channels of 24-bit samples in base64, for a script that writes them to a file. */
export function packed(buffer: AudioBuffer): string {
  const sides = [buffer.getChannelData(0), buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : buffer.getChannelData(0)];
  const bytes = new Uint8Array(buffer.length * 6);
  let at = 0;
  for (let i = 0; i < buffer.length; i++) for (const side of sides) {
    const value = Math.max(-8388608, Math.min(8388607, Math.round((side[i] ?? 0) * 8388607)));
    bytes[at++] = value & 255;
    bytes[at++] = (value >> 8) & 255;
    bytes[at++] = (value >> 16) & 255;
  }
  let text = "";
  for (let i = 0; i < bytes.length; i += 32_766) text += btoa(String.fromCharCode(...bytes.subarray(i, i + 32_766)));
  return text;
}
