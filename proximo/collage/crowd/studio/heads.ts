import { skinLight, type HEAD_VIEWS, type Who } from "../print/table";
import type { Numbers } from "./darkroom";
import { HAIR_STYLES, type HairStyle } from "./glsl/hair";
import { HAT_KINDS, type HatKind } from "./glsl/hats";
import { turned, type Point } from "./turns";

/** Somebody's head, in a few numbers. Everything left out is ordinary. Nobody here is anybody. */
export interface Head {
  readonly skin: number;
  /** Style, size 0 to 1, how far down it hangs, how light. */
  readonly hair: readonly [HairStyle, number, number, number];
  readonly hat?: readonly [HatKind, tilt?: number, size?: number, turn?: number];
  /** 0.03 is a shadow of a beard, 1 a full one. */
  readonly beard?: number;
  readonly moustache?: true;
  /** Thin, thick, dark. */
  readonly glasses?: 1 | 2 | 3;
  readonly earrings?: number;
  readonly lines?: number;
  readonly grey?: number;
  /** Width, depth, jaw, chin. */
  readonly skull?: readonly [number, number, number, number];
  /** Nose, brow, neck. */
  readonly features?: readonly [number, number, number];
  /** Children have smaller heads on smaller bodies. */
  readonly child?: true;
}

const MAN = [1, 1, 1.04, 1.02] as const;
const BROAD = [1.07, 1.02, 1.14, 1] as const;
const LONG = [0.95, 1.02, 0.98, 1.09] as const;
const SOFT = [0.96, 0.98, 0.86, 0.94] as const;
const ROUND = [1.04, 1, 0.98, 0.92] as const;
const FINE = [0.92, 0.98, 0.84, 1] as const;
const SMALL = [1.02, 1.04, 0.8, 0.84] as const;
const HERS = [0.88, 0.78, 0.86] as const;
const HIS = [1.05, 1.05, 1.06] as const;
const KID = [0.76, 0.66, 0.78] as const;

export const HEADS: readonly Head[] = [
  { skin: 0.3, hair: ["flattop", 0.8, 0, 0.07], skull: MAN, features: HIS, beard: 0.03 },
  { skin: 0.7, hair: ["perm", 0.7, 0, 0.32], skull: SOFT, features: HERS, earrings: 1 },
  { skin: 0.66, hair: ["mullet", 0.6, -0.9, 0.2], skull: MAN, features: HIS, moustache: true },
  { skin: 0.34, hair: ["afro", 0.7, 0, 0.06], skull: SOFT, features: HERS, earrings: 1.3 },
  { skin: 0.68, hair: ["short", 0.7, 0, 0.14], hat: ["cap", 0.05, 0, 0.25], skull: LONG, features: HIS },
  { skin: 0.52, hair: ["straight", 0.4, -0.95, 0.07], skull: FINE, features: HERS },
  { skin: 0.36, hair: ["bald", 0, 0, 0.1], skull: BROAD, features: HIS, beard: 0.9 },
  { skin: 0.72, hair: ["ponytail", 0.8, -0.1, 0.5], skull: SOFT, features: HERS },
  { skin: 0.28, hair: ["buzz", 0, 0, 0.05], hat: ["backcap", 0, 0], skull: MAN, features: [1.15, 1, 1.05] },
  { skin: 0.7, hair: ["horseshoe", 0, 0, 0.62], skull: ROUND, features: [1.2, 1.1, 1.1], glasses: 1, lines: 0.8, moustache: true },
  { skin: 0.44, hair: ["curls", 0.8, 0, 0.08], skull: MAN, features: HIS, beard: 0.03 },
  { skin: 0.34, hair: ["puffs", 0.7, 0, 0.05], skull: SMALL, features: KID, child: true },
  { skin: 0.69, hair: ["curtains", 0.7, 0, 0.36], skull: LONG, features: [1.05, 0.95, 0.95] },
  { skin: 0.32, hair: ["braids", 0, -0.9, 0.05], skull: SOFT, features: HERS, earrings: 1 },
  { skin: 0.6, hair: ["short", 1, 0, 0.06], skull: BROAD, features: HIS, glasses: 2 },
  { skin: 0.71, hair: ["bob", 0.6, -0.5, 0.12], skull: SOFT, features: HERS, glasses: 1 },
  { skin: 0.68, hair: ["spiky", 0.9, 0, 0.55], skull: MAN, features: [1, 0.95, 1] },
  { skin: 0.3, hair: ["locs", 0, -0.75, 0.06], skull: LONG, features: HIS, beard: 0.45 },
  { skin: 0.66, hair: ["waves", 0.8, -0.85, 0.22], skull: FINE, features: HERS },
  { skin: 0.58, hair: ["straight", 0.3, -0.8, 0.06], hat: ["scarf"], skull: SOFT, features: HERS },
  { skin: 0.7, hair: ["short", 0.4, 0, 0.6], hat: ["beanie", 0, 0.6], skull: MAN, features: HIS, beard: 0.7 },
  { skin: 0.35, hair: ["short", 0.2, 0, 0.5], skull: MAN, features: HIS, glasses: 2, lines: 0.7, grey: 1, moustache: true },
  { skin: 0.55, hair: ["short", 0.8, 0, 0.07], skull: SMALL, features: KID, child: true },
  { skin: 0.29, hair: ["cornrows", 0, -0.55, 0.05], skull: LONG, features: HIS, beard: 0.03, earrings: 0.7 },
  { skin: 0.73, hair: ["bun", 0.8, 0, 0.66], skull: FINE, features: HERS, lines: 0.7, glasses: 1, grey: 0.8 },
  { skin: 0.64, hair: ["short", 0.6, 0, 0.16], hat: ["bucket"], skull: MAN, features: HIS },
  { skin: 0.31, hair: ["bun", 1, 0, 0.05], hat: ["wrap", 0.06, 0.8], skull: SOFT, features: HERS, earrings: 1.5 },
  { skin: 0.71, hair: ["short", 0.9, 0, 0.26], skull: BROAD, features: HIS, beard: 1 },
  { skin: 0.5, hair: ["waves", 1, -0.75, 0.06], skull: SOFT, features: HERS, earrings: 1.2 },
  { skin: 0.38, hair: ["afro", 0.25, 0, 0.06], skull: MAN, features: HIS, glasses: 3 },
  { skin: 0.7, hair: ["pigtails", 0.6, -0.6, 0.45], skull: SMALL, features: KID, child: true },
  { skin: 0.62, hair: ["short", 0.5, 0, 0.09], hat: ["backcap", -0.05], skull: LONG, features: [1, 1, 1], glasses: 2 },
  { skin: 0.27, hair: ["short", 0.15, 0, 0.04], skull: BROAD, features: [1.2, 1.1, 1.15], beard: 0.35 },
  { skin: 0.69, hair: ["perm", 1, 0, 0.6], hat: ["band"], skull: SOFT, features: HERS },
  { skin: 0.57, hair: ["ponytail", 0.7, -0.35, 0.07], hat: ["visor"], skull: FINE, features: HERS },
  { skin: 0.7, hair: ["horseshoe", 0, 0, 0.7], hat: ["flatcap"], skull: ROUND, features: [1.25, 1.1, 1], lines: 1, grey: 1 },
  { skin: 0.33, hair: ["curls", 0.5, 0, 0.05], hat: ["scrunchie"], skull: SOFT, features: HERS, earrings: 1.2 },
  { skin: 0.65, hair: ["curls", 1, 0, 0.18], skull: LONG, features: HIS, glasses: 1, beard: 0.3 },
  { skin: 0.31, hair: ["buzz", 0, 0, 0.05], hat: ["bandana"], skull: MAN, features: HIS, beard: 0.03 },
  { skin: 0.68, hair: ["straight", 0.8, -0.9, 0.58], skull: SOFT, features: HERS },
  { skin: 0.42, hair: ["bald", 0, 0, 0.1], skull: LONG, features: HIS, glasses: 1, lines: 0.6, beard: 0.03 },
  { skin: 0.66, hair: ["short", 0.6, 0, 0.42], hat: ["cap", -0.04, 0, -0.2], skull: SMALL, features: KID, child: true },
  { skin: 0.36, hair: ["short", 0.5, 0, 0.05], hat: ["hood"], skull: MAN, features: HIS },
  { skin: 0.61, hair: ["bob", 1, -0.4, 0.05], skull: ROUND, features: HERS },
  { skin: 0.71, hair: ["curtains", 1, 0, 0.62], skull: SOFT, features: [0.9, 0.85, 0.9] },
  { skin: 0.3, hair: ["afro", 1, 0, 0.05], hat: ["band"], skull: MAN, features: HIS, beard: 0.25 },
  { skin: 0.7, hair: ["short", 0.75, 0, 0.75], skull: LONG, features: [1.15, 1.1, 0.95], lines: 0.9, grey: 1 },
  { skin: 0.48, hair: ["short", 1, 0, 0.05], skull: MAN, features: [1.1, 1.05, 1], moustache: true, beard: 0.03 },
  { skin: 0.33, hair: ["locs", 0, -0.4, 0.06], hat: ["beanie", 0.04, 0.9], skull: FINE, features: HERS },
  { skin: 0.69, hair: ["short", 0.8, 0, 0.3], hat: ["pompom", 0, 0.7], skull: SMALL, features: KID, child: true },
  { skin: 0.67, hair: ["waves", 0.5, -0.65, 0.5], hat: ["cap", 0, 0, 0.1], skull: FINE, features: HERS },
  { skin: 0.46, hair: ["straight", 0.6, -0.7, 0.05], skull: LONG, features: HIS, beard: 0.4 },
  { skin: 0.29, hair: ["bob", 0.8, -0.45, 0.05], skull: SOFT, features: HERS, glasses: 2, earrings: 0.8 },
  { skin: 0.72, hair: ["mullet", 1, -0.8, 0.6], hat: ["bandana"], skull: MAN, features: HIS, beard: 0.2 },
  { skin: 0.37, hair: ["short", 0.3, 0, 0.62], skull: ROUND, features: HERS, lines: 0.8, grey: 1, glasses: 1, earrings: 0.8 },
  { skin: 0.56, hair: ["spiky", 0.6, 0, 0.06], skull: MAN, features: [1, 1, 1], glasses: 3 },
];

/** The ways every head was photographed. */
export type View = (typeof HEAD_VIEWS)[number];
/** Who a head can belong to. */
export const whoseHead = (head: Head): Who => (head.child ? "child" : head.features === HERS ? "woman" : "man");

/** World units from chin to crown. */
export const CHIN_TO_CROWN = 0.37;

export interface Sitting { yaw: number; pitch: number; roll: number; open: number; smile: number; shift: Point }

/** Nobody holds a head exactly like anybody else, so every view has the person's own small turn on top. */
export function sitting(index: number, view: View): Sitting {
  const own = (step: number): number => ((Math.sin(index * 12.9898 + step * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;
  const side = own(9) > 0 ? 1 : -1;
  const [yaw, pitch, roll] = [own(1) * 0.3, own(2) * 0.16, own(3) * 0.26];
  const smile = own(6) + 0.6;
  const talks = (turn: number): number => (own(turn) > 0.1 ? 0.45 : own(turn) > -0.2 ? 0.22 : 0);
  if (view === "right") return { yaw: 0.72 + yaw, pitch: 0.06 + pitch, roll: roll * 0.8, open: talks(4), smile, shift: [0.03, 0, 0.02] };
  if (view === "left") return { yaw: -0.72 + yaw, pitch: 0.06 + pitch, roll: roll * 0.8, open: talks(5), smile, shift: [-0.03, 0, 0.02] };
  if (view === "shout") return { yaw: 0.22 * side + yaw, pitch: -0.2 + pitch, roll: roll * 1.2, open: 0.8 + own(7) * 0.4, smile: 1, shift: [0, 0.01, 0.03] };
  if (view === "down") return { yaw: -0.3 * side + yaw, pitch: 0.42 + pitch, roll, open: 0, smile: 0.1, shift: [0, -0.04, 0.09] };
  return { yaw: 0.1 * side + yaw, pitch: 0.05 + pitch, roll, open: own(8) > 0.25 ? 0.25 : 0, smile, shift: [0, 0, 0] };
}

export const headNumbers = (index: number, view: View): Numbers => numbersOf(HEADS[index % HEADS.length] as Head, index, sitting(index, view));

/** One head in one turn, ready for the studio. */
export function numbersOf(head: Head, index: number, { yaw, pitch, roll, open, smile, shift }: Sitting, close = false): Numbers {
  const [nose, brow, neck] = head.features ?? [1, 1, 1];
  const [kind, tilt = 0, size = 0.5, turn = 0] = head.hat ?? ["none"];
  const [style, much, low, tone] = head.hair;
  const seed = ((index * 0.6180339) % 1 + 1) % 1;
  return {
    uHead: turned(yaw, pitch, roll),
    uSocket: [shift[0], 0.335 + shift[1], 0.06 + shift[2]],
    uSmile: smile,
    uSkull: head.skull ?? MAN,
    uFeatures: [nose, brow, open, neck],
    uWear: [head.beard ?? 0, head.moustache ? 1 : 0, head.glasses ?? 0, head.earrings ?? 0],
    uHair: [HAIR_STYLES.indexOf(style), much, low, seed],
    uHat: [HAT_KINDS.indexOf(kind), tilt, size, turn],
    uTone: [skinLight(head.skin), tone, 0.8],
    uAge: [head.lines ?? 0, head.grey ?? 0, close ? 1 : 0, 0],
  };
}
