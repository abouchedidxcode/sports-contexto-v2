import table from "./list.json";

export type SoundName = keyof typeof table.sounds;

/** One variation of one sound, somewhere inside a long strip. */
export interface Take {
  readonly buffer: AudioBuffer;
  /** Seconds into the buffer. */
  readonly start: number;
  readonly length: number;
  /** How loud its loudest tenth of a second is, in dB. The mix is written against this, so all takes of a cue match. */
  readonly loud: number;
  /** Seconds from the start to the moment an eye would match with it. */
  readonly peakAt: number;
  /** For an instrument: which note this is. 0 for everything else. */
  readonly note: number;
}

export interface Shelf {
  takes(name: SoundName): readonly Take[];
  /** Settles when what the cover needs is here. Never rejects. */
  readonly first: Promise<void>;
  /** Settles when everything is here, or when it is clear that some of it will not come. */
  readonly all: Promise<void>;
}

/** Where the files are and how to turn one into samples. The lab and the tests bring their own. */
export interface Supplier {
  fetch(file: string, urgent: boolean): Promise<ArrayBuffer>;
  decode(data: ArrayBuffer, rate: number): Promise<AudioBuffer>;
}

/** The first files hold everything the cover needs, see tools/audio/soundshop/banks.py. */
const FIRST = 2;
const TRIES = [0, 1200, 5000] as const;
/** The strips start with a click. Decoders put a different little silence in front of a file each, the click tells how much. */
const CLICK_WITHIN = 0.2;

export const SOUND_NAMES = Object.keys(table.sounds) as SoundName[];
export const isSound = (name: string): name is SoundName => name in table.sounds;

/** Seconds from the start of the buffer to the click. */
export function findClick(samples: Float32Array, rate: number): number {
  const reach = Math.min(samples.length, Math.round(CLICK_WITHIN * rate));
  let top = 0;
  for (let i = 0; i < reach; i++) top = Math.max(top, Math.abs(samples[i] ?? 0));
  if (top < 0.05) return table.click;
  for (let i = 0; i < reach; i++) if (Math.abs(samples[i] ?? 0) >= top * 0.6) return i / rate;
  return table.click;
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

export function createShelf(supplier: Supplier): Shelf {
  const kept = new Map<SoundName, readonly Take[]>();

  const unpack = (bank: number, buffer: AudioBuffer): void => {
    const click = findClick(buffer.getChannelData(0), buffer.sampleRate);
    for (const name of SOUND_NAMES) {
      const entry = table.sounds[name];
      if (entry.bank !== bank) continue;
      kept.set(name, entry.takes.map(([start = 0, length = 0, loud = -20, peakAt = 0], i) => ({ buffer, start: click + start, length, loud, peakAt, note: entry.notes[i] ?? 0 })));
    }
  };

  const bring = async (bank: number): Promise<void> => {
    const entry = table.banks[bank];
    if (!entry) return;
    for (const wait of TRIES) {
      if (wait) await pause(wait);
      try {
        unpack(bank, await supplier.decode(await supplier.fetch(entry.file, bank < FIRST), entry.rate));
        return;
      } catch {
        /* A file that does not come is tried again. After that its sounds stay silent, the game goes on. */
      }
    }
  };

  const numbers = table.banks.map((_, i) => i);
  const first = Promise.all(numbers.slice(0, FIRST).map(bring)).then(() => undefined);
  const all = first.then(async () => { for (const bank of numbers.slice(FIRST)) await bring(bank); });
  return { takes: (name) => kept.get(name) ?? [], first, all };
}
