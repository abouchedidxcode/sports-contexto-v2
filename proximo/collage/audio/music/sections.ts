import type { Lead, RoundMusic } from "./rounds";

/** How much of everybody is in the mix, 0 to 1. */
export interface Mix {
  kick: number; snare: number; ghost: number; hat: number; open: number; shaker: number; conga: number; clap: number; paper: number;
  bass: number; chops: number; hook: number; answer: number; horns: number; wah: number;
}
export type Player = keyof Mix;

const NOBODY: Mix = { kick: 0, snare: 0, ghost: 0, hat: 0, open: 0, shaker: 0, conga: 0, clap: 0, paper: 0, bass: 0, chops: 0, hook: 0, answer: 0, horns: 0, wah: 0 };

/** Four bars of an arrangement. */
export type Block = "tune" | "other" | "ride" | "low" | "air";
const BLOCKS: Readonly<Record<Block, Partial<Mix>>> = {
  /** The tune is told. */
  tune: { kick: 0.9, snare: 0.9, ghost: 0.8, hat: 0.8, open: 0.7, paper: 0.7, bass: 0.9, chops: 0.66, hook: 0.9, answer: 0.8 },
  /** The same tune, whispered by the other instrument. */
  other: { kick: 0.85, snare: 0.8, ghost: 0.8, hat: 0.6, open: 0.5, paper: 0.6, bass: 0.9, chops: 0.5, hook: 0.62 },
  /** The groove rides, the guitar says a word now and then. */
  ride: { kick: 0.9, snare: 0.85, ghost: 0.8, hat: 0.8, open: 0.6, paper: 0.7, bass: 0.9, chops: 0.8, answer: 0.75 },
  /** Bass and drums only. */
  low: { kick: 0.9, snare: 0.8, ghost: 0.7, hat: 0.55, paper: 0.7, bass: 1, chops: 0.25 },
  /** The kit steps out and the chords stay. */
  air: { kick: 0.4, ghost: 0.5, hat: 0.3, paper: 0.5, bass: 0.75, chops: 0.85, answer: 0.6 },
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
  extras: Partial<Mix>;
}

export const SECTIONS: Readonly<Record<SectionName, Section>> = {
  full: { level: 0, tone: 19_000, blocks: ["tune"], heat: 1.08, extras: { horns: 1, clap: 0.7, shaker: 0.6 } },
  cover: { level: -2, tone: 15_000, blocks: ["tune", "ride", "tune", "low"], heat: 1, extras: { horns: 0.5 } },
  think: { level: -7.5, tone: 6_500, blocks: ["tune", "ride", "low", "other", "air", "ride"], heat: 0.86, extras: {} },
  close: { level: -4.5, tone: 13_000, blocks: ["ride", "tune", "ride", "low"], heat: 1, extras: { horns: 0.7, shaker: 0.7, wah: 0.8, clap: 0.35 } },
  between: { level: -5, tone: 9_000, blocks: ["other", "ride", "tune"], heat: 0.92, extras: { shaker: 0.4 } },
  finale: { level: -0.5, tone: 19_000, blocks: ["tune", "ride", "tune", "tune"], heat: 1.05, extras: { horns: 1, clap: 0.8, shaker: 0.8, wah: 0.6, conga: 0.6 } },
};

/** Who plays how much in this block of this section, in this round. */
export function mixOf(section: Section, block: Block, round: RoundMusic): Mix {
  const mix = { ...NOBODY, ...BLOCKS[block] };
  const { extras } = section;
  const guests: Partial<Mix> = { horns: round.horns, conga: round.conga, shaker: round.shaker, wah: round.wah };
  for (const who of ["horns", "conga", "shaker", "wah", "clap"] as const) {
    const quiet = block === "low" || block === "air" ? 0.5 : 1;
    const asked = who === "clap" ? extras.clap ?? 0 : Math.max(extras[who] ?? 0, section.heat < 0.9 ? 0 : (guests[who] ?? 0) * 0.9);
    mix[who] = Math.min(1, asked * quiet);
  }
  /* In the calm sections only one guest sits in, and softly. */
  if (section.heat < 0.9) { mix.conga = round.conga * 0.5; mix.shaker = round.shaker * 0.4; }
  return mix;
}

/** The tune belongs to the lead of the round, except when it is whispered. */
export const leadOf = (round: RoundMusic, block: Block): Lead => (block === "other" ? (round.lead === "guitar" ? "piano" : "guitar") : round.lead);
