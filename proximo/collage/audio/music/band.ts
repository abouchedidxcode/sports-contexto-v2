import { createBag, type Bag, type Dice } from "../engine/chance";
import { gainOf } from "../engine/desk";
import type { Pressing } from "../engine/pressing";
import type { Voice, Voices } from "../engine/voices";
import type { Shelf, SoundName, Take } from "../shelf/shelf";

export type Tuned = "piano" | "bass" | "guitar" | "horns";
export type Drum = "kick" | "snare" | "ghost" | "hat" | "open" | "shaker" | "conga" | "clap" | "crash" | "wah" | "slap" | "snip" | "staple" | "scratch" | "riser" | "hey";

interface Part {
  sound: SoundName;
  /** Loudness in dB when played as hard as it goes. */
  loud: number;
  /** How much quieter the softest touch is, in dB. */
  range: number;
  pan: number;
  /** Seconds behind the beat. The kit leans back a little, that is where the nod comes from. */
  late: number;
  /** How far single hits stray, in seconds. */
  loose: number;
  /** Highest pitch of the softest and of the hardest touch. */
  tops: readonly [number, number];
}

const TUNED: Readonly<Record<Tuned, Part>> = {
  piano: { sound: "band.piano", loud: -19, range: 10, pan: 0.14, late: 0.004, loose: 0.004, tops: [1200, 7000] },
  bass: { sound: "band.bass", loud: -16, range: 9, pan: 0, late: 0.013, loose: 0.003, tops: [700, 4000] },
  guitar: { sound: "band.guitar", loud: -14, range: 9, pan: -0.2, late: 0.008, loose: 0.005, tops: [2600, 14000] },
  horns: { sound: "band.horns", loud: -25, range: 12, pan: 0.24, late: 0.002, loose: 0.003, tops: [2500, 14000] },
};

const DRUMS: Readonly<Record<Drum, Part>> = {
  kick: { sound: "band.kick", loud: -10.5, range: 14, pan: 0, late: 0, loose: 0.0015, tops: [2500, 20000] },
  snare: { sound: "band.snare", loud: -11, range: 14, pan: 0.03, late: 0.007, loose: 0.002, tops: [5000, 20000] },
  ghost: { sound: "band.ghost", loud: -22, range: 12, pan: 0.05, late: 0.004, loose: 0.004, tops: [5000, 20000] },
  hat: { sound: "band.hat", loud: -24.5, range: 12, pan: -0.16, late: 0.002, loose: 0.003, tops: [7000, 20000] },
  open: { sound: "band.open", loud: -24, range: 10, pan: -0.16, late: 0.002, loose: 0.003, tops: [9000, 20000] },
  shaker: { sound: "band.shaker", loud: -30, range: 10, pan: 0.38, late: 0.003, loose: 0.004, tops: [8000, 20000] },
  conga: { sound: "band.conga", loud: -22, range: 12, pan: -0.42, late: 0.005, loose: 0.004, tops: [3000, 20000] },
  clap: { sound: "crowd.clap", loud: -22, range: 10, pan: 0, late: 0.006, loose: 0.003, tops: [6000, 20000] },
  crash: { sound: "band.crash", loud: -21, range: 10, pan: 0.2, late: 0, loose: 0, tops: [8000, 20000] },
  wah: { sound: "band.wah", loud: -25, range: 12, pan: 0.42, late: 0.006, loose: 0.004, tops: [4000, 20000] },
  slap: { sound: "paper.slap", loud: -17, range: 12, pan: -0.06, late: 0.005, loose: 0.002, tops: [6000, 20000] },
  snip: { sound: "paper.snip", loud: -26, range: 10, pan: 0.3, late: 0.002, loose: 0.003, tops: [9000, 20000] },
  staple: { sound: "staple", loud: -25, range: 10, pan: -0.3, late: 0.002, loose: 0.003, tops: [9000, 20000] },
  scratch: { sound: "band.scratch", loud: -19, range: 10, pan: 0.18, late: 0, loose: 0.002, tops: [6000, 20000] },
  riser: { sound: "band.riser", loud: -24, range: 10, pan: 0, late: 0, loose: 0, tops: [20000, 20000] },
  hey: { sound: "crowd.hey", loud: -19, range: 10, pan: 0, late: 0, loose: 0.004, tops: [7000, 20000] },
};
export const DRUM_NAMES = Object.keys(DRUMS) as Drum[];

export interface Band {
  note(who: Tuned, pitch: number, at: number, force: number, length: number, slide?: boolean): Voice | null;
  /** `which` picks a certain take, otherwise they take turns. */
  hit(what: Drum, at: number, force: number, which?: number): Voice | null;
}

/** For listening to one of them alone. The game never sets it. */
export type Heard = (who: Tuned | Drum) => boolean;

/** Plays single notes and hits on the baked instruments. Knows nothing about bars or chords. */
export function createBand(shelf: Shelf, voices: Voices, to: Omit<Pressing, "dispose">, roll: Dice, heard: Heard = () => true): Band {
  const bags = new Map<Drum, Bag>();
  const bagOf = (what: Drum): Bag => {
    const known = bags.get(what) ?? createBag(roll);
    bags.set(what, known);
    return known;
  };
  const stray = (much: number): number => (roll() * 2 - 1) * much;

  const sound = (part: Part, node: AudioNode, take: Take, at: number, force: number, more: { rate?: number; length?: number; fall?: number; bend?: { by: number; over: number } }): Voice => {
    const hard = Math.max(0, Math.min(1, force));
    const decibels = part.loud - part.range * (1 - hard) - take.loud + stray(0.7);
    const [dull, bright] = part.tops;
    return voices.play({
      take, to: node, at: at + part.late + stray(part.loose), gain: gainOf(decibels), pan: part.pan,
      top: dull * (bright / dull) ** hard, rank: 1, ...more,
    });
  };

  return {
    note(who, pitch, at, force, length, slide = false) {
      if (!heard(who)) return null;
      const part = TUNED[who];
      let best: Take | undefined;
      for (const take of shelf.takes(part.sound)) if (!best || Math.abs(take.note - pitch) < Math.abs(best.note - pitch)) best = take;
      if (!best) return null;
      const rate = 2 ** ((pitch - best.note) / 12);
      return sound(part, who === "bass" ? to.low : to.melody, best, at, force, { rate, length, fall: 0.07, ...(slide ? { bend: { by: -1, over: 0.055 } } : {}) });
    },
    hit(what, at, force, which) {
      if (!heard(what)) return null;
      const part = DRUMS[what];
      const takes = shelf.takes(part.sound);
      const take = takes[which ?? bagOf(what).next(takes.length)];
      if (!take) return null;
      /* Paper has a way of its own to get going. What has to be on the beat is its loudest moment. */
      const early = part.sound.startsWith("band.") ? 0 : take.peakAt;
      return sound(part, to.kit, take, at - early, force, { rate: 1 + stray(0.012) });
    },
  };
}
