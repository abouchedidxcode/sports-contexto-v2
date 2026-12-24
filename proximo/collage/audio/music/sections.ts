import type { Lead, RoundMusic } from "./rounds";

/** How much of everybody is in the mix, 0 to 1. */
export interface Mix {
  kick: number; snare: number; ghost: number; hat: number; open: number; shaker: number; conga: number; clap: number; paper: number; scratch: number;
  bass: number; keys: number; hook: number; answer: number; horns: number; wah: number;
}
export type Player = keyof Mix;

const NOBODY: Mix = { kick: 0, snare: 0, ghost: 0, hat: 0, open: 0, shaker: 0, conga: 0, clap: 0, paper: 0, scratch: 0, bass: 0, keys: 0, hook: 0, answer: 0, horns: 0, wah: 0 };

/** Four bars of an arrangement. */
export type Block = "tune" | "other" | "ride" | "low" | "air";
const BLOCKS: Readonly<Record<Block, Partial<Mix>>> = {
  /** The tune is told. */
  tune: { kick: 0.95, snare: 0.95, ghost: 0.7, hat: 0.85, open: 0.7, paper: 0.7, bass: 0.9, keys: 0.75, hook: 0.95, answer: 0.75 },
  /** The same tune, whispered by the other instrument. */
  other: { kick: 0.85, snare: 0.8, ghost: 0.7, hat: 0.6, open: 0.5, paper: 0.6, bass: 0.85, keys: 0.55, hook: 0.62 },
  /** The loop rides, now and then somebody says a word. */
  ride: { kick: 0.95, snare: 0.9, ghost: 0.8, hat: 0.85, open: 0.6, paper: 0.8, bass: 0.95, keys: 0.95, answer: 0.8 },
  /** Bass and drums only. */
  low: { kick: 0.95, snare: 0.9, ghost: 0.7, hat: 0.6, paper: 0.8, bass: 1, keys: 0.22 },
  /** The kit steps out and the piano stays. */
  air: { kick: 0.4, ghost: 0.4, hat: 0.35, paper: 0.55, bass: 0.7, keys: 0.95, answer: 0.6 },
};

export type SectionName = "full" | "cover" | "think" | "close" | "between" | "finale";
export interface Section {
  /** dB under the loudest. */
  level: number;
  /** Highest pitch the music has, in Hz. Lower is further back. */
  tone: number;
  /** Which blocks follow each other. The first one always comes first, after that they take turns. */
  blocks: readonly [Block, ...Block[]];
  /** Everybody plays harder or softer by this. */
  heat: number;
  /** The kit does it again by this. In the calm parts the tune is in front and the drums only keep the time. */
  kit: number;
  calm: boolean;
  /** Every eighth bar the hand goes on the record for the last beat. */
  breaks: boolean;
  extras: Partial<Mix>;
}

export const SECTIONS: Readonly<Record<SectionName, Section>> = {
  full: { level: 0, tone: 19_000, blocks: ["tune"], heat: 1.06, kit: 1, calm: false, breaks: false, extras: { horns: 0.9, clap: 0.6, shaker: 0.5, scratch: 0.8 } },
  cover: { level: -1.5, tone: 16_000, blocks: ["ride", "tune", "low", "tune"], heat: 1, kit: 1, calm: false, breaks: true, extras: { horns: 0.5, scratch: 0.7 } },
  think: { level: -4.5, tone: 7_000, blocks: ["other", "ride", "tune", "air", "ride", "low"], heat: 0.9, kit: 0.72, calm: true, breaks: false, extras: {} },
  close: { level: -2.5, tone: 14_000, blocks: ["ride", "tune", "ride", "low"], heat: 1, kit: 0.95, calm: false, breaks: true, extras: { horns: 0.6, shaker: 0.7, wah: 0.7, clap: 0.3, scratch: 0.5 } },
  between: { level: -3.5, tone: 10_000, blocks: ["other", "ride", "tune"], heat: 0.95, kit: 0.85, calm: false, breaks: false, extras: { shaker: 0.4 } },
  finale: { level: 0, tone: 19_000, blocks: ["tune", "ride", "tune", "tune"], heat: 1.06, kit: 1, calm: false, breaks: true, extras: { horns: 1, clap: 0.8, shaker: 0.7, wah: 0.5, conga: 0.5, scratch: 1 } },
};

/** Who plays how much in this block of this section, in this round. */
export function mixOf(section: Section, block: Block, round: RoundMusic): Mix {
  const mix = { ...NOBODY, ...BLOCKS[block] };
  const { extras, calm } = section;
  const guests: Partial<Mix> = { horns: round.horns, conga: round.conga, shaker: round.shaker, wah: round.wah };
  for (const who of ["horns", "conga", "shaker", "wah", "clap", "scratch"] as const) {
    const quiet = block === "low" || block === "air" ? 0.5 : 1;
    mix[who] = Math.min(1, Math.max(extras[who] ?? 0, calm ? 0 : (guests[who] ?? 0) * 0.9) * quiet);
  }
  /* In the calm sections only one guest sits in, and softly. */
  if (calm) { mix.conga = round.conga * 0.5; mix.shaker = round.shaker * 0.4; }
  return mix;
}

/** The tune belongs to the lead of the round, except when it is whispered. */
export const leadOf = (round: RoundMusic, block: Block): Lead => (block === "other" ? (round.lead === "piano" ? "guitar" : "piano") : round.lead);
