import type { Who } from "../print/table";
import type { Garment, Pattern } from "./glsl/clothes";
import { POSES, type PoseName } from "./poses";
import { stanceOf, type Stance } from "./stance";

export interface Outfit {
  readonly who: Who;
  /** Width, depth, belly, bust. */
  readonly build: readonly [number, number, number, number];
  readonly arms: number;
  /** Kind, sleeve length (0 none, 0.4 short, 1 to the wrist), how loose. */
  readonly wears: readonly [Garment, number, number];
  /** Print, its size, tone of the second colour (0 black, 1 white), tone of the first. */
  readonly print?: readonly [Pattern, size?: number, second?: number, first?: number];
}

const SLIM = [0.9, 0.95, 0, 0] as const;
const MAN = [1, 1, 0.05, 0] as const;
const BIG = [1.1, 1.12, 0.6, 0] as const;
const STRONG = [1.12, 1.05, 0, 0] as const;
const LADY = [0.86, 0.92, 0, 0.8] as const;
const MUM = [0.98, 1.04, 0.35, 1] as const;
const KID = [0.8, 0.92, 0, 0] as const;

export const OUTFITS: readonly Outfit[] = [
  { who: "man", build: MAN, arms: 1, wears: ["tee", 0.42, 0.7] },
  { who: "woman", build: LADY, arms: 0.82, wears: ["roll", 1, 0.4] },
  { who: "man", build: BIG, arms: 1.12, wears: ["sweat", 1, 0.9] },
  { who: "woman", build: LADY, arms: 0.8, wears: ["open", 1, 0.8], print: ["plain", 0, 0.85] },
  { who: "man", build: STRONG, arms: 1.12, wears: ["tank", 0, 0.5], print: ["piping", 0, 0.9] },
  { who: "child", build: KID, arms: 0.72, wears: ["tee", 0.46, 0.9], print: ["raglan", 0, 0.9] },
  { who: "man", build: MAN, arms: 1, wears: ["open", 1, 0.7], print: ["plaid", 0.11, 0.85] },
  { who: "woman", build: MUM, arms: 0.95, wears: ["tee", 0.44, 0.8], print: ["shapes", 0.12, 0.9] },
  { who: "man", build: SLIM, arms: 0.92, wears: ["zip", 1, 0.8], print: ["chevron", 0, 0.9] },
  { who: "man", build: STRONG, arms: 1.06, wears: ["hoodie", 1, 0.8] },
  { who: "woman", build: LADY, arms: 0.8, wears: ["tee", 0.36, 0.3], print: ["stripes", 0.075, 0.9] },
  { who: "man", build: BIG, arms: 1.1, wears: ["shirt", 0.46, 0.7], print: ["stripes", 0.17, 0.88] },
  { who: "child", build: KID, arms: 0.74, wears: ["hoodie", 1, 0.7] },
  { who: "man", build: MAN, arms: 1, wears: ["vest", 1, 0.5], print: ["plain", 0, 0.5] },
  { who: "woman", build: MUM, arms: 0.92, wears: ["sweat", 1, 0.9], print: ["block", 0, 0.88] },
  { who: "man", build: MAN, arms: 1, wears: ["zip", 1, 0.9], print: ["block", 0, 0.88] },
  { who: "woman", build: LADY, arms: 0.8, wears: ["bib", 0.4, 0.5], print: ["stripes", 0.05, 0.9] },
  { who: "man", build: SLIM, arms: 0.92, wears: ["shirt", 1, 0.5], print: ["pinstripe", 0.05, 0.06] },
  { who: "woman", build: LADY, arms: 0.82, wears: ["puffer", 1, 0.6] },
  { who: "man", build: MAN, arms: 1, wears: ["sweat", 1, 0.8], print: ["band", 0.045, 0.9] },
  { who: "child", build: KID, arms: 0.74, wears: ["sweat", 1, 0.8], print: ["stripes", 0.13, 0.88] },
  { who: "woman", build: LADY, arms: 0.84, wears: ["tank", 0, 0.3] },
  { who: "man", build: BIG, arms: 1.05, wears: ["shirt", 1, 0.6], print: ["argyle", 0.12, 0.86] },
  { who: "man", build: MAN, arms: 0.98, wears: ["blazer", 1, 0.4], print: ["plain", 0, 0.86] },
];

/** Joints of one outfit in one pose, ready for the studio. Nobody does it exactly like the next person. */
export const stance = (index: number, name: PoseName): Stance =>
  stanceOf(OUTFITS[index % OUTFITS.length] as Outfit, POSES[name], { seed: index * 7.13 + name.length * 3.1, cloth: (index * 0.381966) % 1 });
