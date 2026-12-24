import type { ThemeName } from "./themes";

export type Lead = "piano" | "guitar" | "horns";

/** The same record, seven times round the town: every round a little higher, a little faster, with somebody else in front. */
export interface RoundMusic {
  readonly theme: ThemeName;
  /** Half tones away from C minor. */
  readonly key: number;
  readonly tempo: number;
  readonly lead: Lead;
  /** Who joins the kit, 0 to 1. */
  readonly conga: number;
  readonly shaker: number;
  readonly wah: number;
  readonly horns: number;
}

export const COVER: RoundMusic = { theme: "stairs", key: 0, tempo: 92, lead: "guitar", conga: 0, shaker: 0.5, wah: 0, horns: 0.6 };

export const ROUNDS: readonly RoundMusic[] = [
  { theme: "stairs", key: 0, tempo: 88, lead: "guitar", conga: 0, shaker: 0, wah: 0, horns: 0 },
  { theme: "block", key: 2, tempo: 90, lead: "piano", conga: 0.8, shaker: 0, wah: 0, horns: 0 },
  { theme: "stairs", key: -3, tempo: 91, lead: "piano", conga: 0, shaker: 0.6, wah: 0.8, horns: 0 },
  { theme: "block", key: -1, tempo: 92, lead: "guitar", conga: 0, shaker: 0.5, wah: 0, horns: 0.6 },
  { theme: "stairs", key: 4, tempo: 94, lead: "piano", conga: 0.7, shaker: 0, wah: 0.6, horns: 0.8 },
  { theme: "block", key: 5, tempo: 95, lead: "guitar", conga: 0.6, shaker: 0.6, wah: 0.8, horns: 0.8 },
  { theme: "stairs", key: 2, tempo: 97, lead: "horns", conga: 0.7, shaker: 0.7, wah: 0.8, horns: 1 },
];

export const FINALE: RoundMusic = { theme: "stairs", key: 0, tempo: 96, lead: "horns", conga: 0.8, shaker: 0.8, wah: 0.8, horns: 1 };

export const roundMusic = (round: number): RoundMusic => ROUNDS[Math.max(0, Math.min(ROUNDS.length - 1, round - 1))] ?? COVER;
