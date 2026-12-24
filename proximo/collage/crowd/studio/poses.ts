import type { View } from "./heads";
import type { Prop } from "./glsl/props";
import type { Point } from "./turns";

/** Which way the hand continues, which way the palm looks, 0 flat to 1 fist (2 points a finger), 0 closed to 1 spread fingers. */
export type Hold = readonly [fingers: Point, palm: Point, curl: number, spread: number];

/** One held moment of a body, photographed once for every build and outfit. Lengths in world units for somebody of ordinary size, x to the right of the picture. */
export interface Pose {
  /** Shift of the chest, then yaw, pitch forward, roll to the left. */
  readonly chest?: readonly [number, number, number, number, number, number];
  /** Both wrists, the one on the left of the picture first. */
  readonly wrists: readonly [Point, Point];
  /** The way each elbow points. */
  readonly elbows?: readonly [Point, Point];
  readonly holds?: readonly [Hold, Hold];
  readonly head: View;
  /** Hands and arms are printed over the head, otherwise the head over the body. */
  readonly over?: true;
  readonly prop?: readonly [Prop, hand?: 0 | 1, turn?: number];
  /** Where a prop is that does not simply sit in a hand, and which way it points. `bent` bends a straw. */
  readonly lies?: { readonly at: Point; readonly way: Point; readonly bent?: number };
}

/** Knee, ankle and turn of the foot on both sides of the picture. */
export interface Legs {
  readonly left: readonly [knee: Point, ankle: Point, turn: number];
  readonly right: readonly [knee: Point, ankle: Point, turn: number];
  readonly trousers: "long" | "short" | "striped" | "skirt";
  /** White shoes instead of black ones. */
  readonly white?: true;
}

const DOWN: readonly [Point, Point] = [[-0.5, -1, -0.15], [0.5, -1, -0.15]];
const OUT: readonly [Point, Point] = [[-1, -0.1, 0.25], [1, -0.1, 0.25]];
const LOW: readonly [Point, Point] = [[-0.35, -1, 0.1], [0.35, -1, 0.1]];
const LAP: readonly [Hold, Hold] = [[[0.35, -0.3, 0.9], [0.2, -0.9, -0.3], 0.35, 0.2], [[-0.35, -0.3, 0.9], [-0.2, -0.9, -0.3], 0.35, 0.2]];
const FISTS: readonly [Hold, Hold] = [[[0.1, 1, 0.1], [0.35, -0.1, 0.9], 1, 0], [[-0.1, 1, 0.1], [-0.35, -0.1, 0.9], 1, 0]];
const PALMS: readonly [Hold, Hold] = [[[0.12, 0.86, 0.5], [1, -0.05, -0.1], 0.05, 0.25], [[-0.12, 0.86, 0.5], [-1, -0.05, -0.1], 0.05, 0.25]];
const OPEN: readonly [Hold, Hold] = [[[-0.35, 1, 0.1], [0.15, -0.05, 1], 0.08, 1], [[0.35, 1, 0.1], [-0.15, -0.05, 1], 0.08, 1]];
const REST: Point = [0.1, 0.5, 0.29];
const REST_LEFT: Point = [-0.1, 0.5, 0.29];
const GRIP: Hold = [[-0.4, 0.15, 0.9], [-0.9, 0.1, -0.4], 0.55, 0.1];
const FIST_UP: Hold = FISTS[1];

export const POSES = {
  rest: { wrists: [REST_LEFT, REST], elbows: DOWN, holds: LAP, head: "court" },
  crossed: { wrists: [[0.115, 0.645, 0.2], [-0.125, 0.6, 0.175]], elbows: [[-1, -0.7, 0.3], [1, -0.7, 0.3]], holds: [[[1, 0.25, -0.15], [0, 0.1, -1], 0.4, 0.1], [[-1, 0.2, -0.2], [0, 0.1, -1], 0.4, 0.1]], head: "court" },
  chin: { chest: [0.02, -0.02, 0.05, -0.12, 0.3, -0.05], wrists: [[-0.04, 0.5, 0.34], [0.075, 0.875, 0.25]], elbows: LOW, holds: [LAP[0], [[-0.25, 0.75, 0.1], [-0.35, 0.55, -0.7], 0.85, 0.1]], head: "court", over: true },
  tellLeft: { chest: [-0.02, 0, 0, -0.42, 0.04, 0.09], wrists: [[-0.34, 0.75, 0.24], [0.06, 0.52, 0.3]], elbows: DOWN, holds: [[[-0.6, 0.5, 0.6], [0.35, 0.85, 0.3], 0.15, 0.7], LAP[1]], head: "left" },
  tellRight: { chest: [0.02, 0, 0, 0.42, 0.04, -0.09], wrists: [[-0.06, 0.52, 0.3], [0.34, 0.75, 0.24]], elbows: DOWN, holds: [LAP[0], [[0.6, 0.5, 0.6], [-0.35, 0.85, 0.3], 0.15, 0.7]], head: "right" },
  lean: { chest: [0, -0.05, 0.1, 0, 0.5, 0], wrists: [[-0.05, 0.47, 0.46], [0.05, 0.47, 0.45]], elbows: DOWN, holds: [[[0.75, 0.1, 0.5], [0.4, -0.1, -0.9], 0.6, 0.1], [[-0.75, 0.05, 0.5], [-0.4, -0.1, -0.9], 0.6, 0.1]], head: "court" },
  tense: { chest: [0, -0.02, 0.03, 0, 0.18, 0], wrists: [[-0.055, 0.865, 0.24], [0.055, 0.86, 0.235]], elbows: LOW, holds: [[[0.45, 0.85, 0], [0.75, -0.3, -0.5], 0.7, 0], [[-0.45, 0.85, 0], [-0.75, -0.3, -0.5], 0.7, 0]], head: "court", over: true },
  apart: { chest: [0, 0.01, 0, 0, 0.05, 0], wrists: [[-0.19, 0.77, 0.33], [0.19, 0.79, 0.33]], elbows: DOWN, holds: PALMS, head: "court" },
  together: { chest: [0, 0.01, 0, 0, 0.05, 0], wrists: [[-0.045, 0.78, 0.35], [0.045, 0.79, 0.35]], elbows: DOWN, holds: PALMS, head: "court" },
  crown: { chest: [0, 0, 0, 0, -0.05, 0], wrists: [[-0.185, 1.2, 0.05], [0.185, 1.2, 0.05]], elbows: OUT, holds: [[[0.72, 0.68, -0.15], [0.55, -0.6, -0.5], 0.3, 0.3], [[-0.72, 0.68, -0.15], [-0.55, -0.6, -0.5], 0.3, 0.3]], head: "down", over: true },
  cheeks: { chest: [0, -0.01, 0.02, 0, 0.08, 0], wrists: [[-0.125, 0.945, 0.2], [0.125, 0.945, 0.2]], elbows: LOW, holds: [[[0.08, 1, -0.12], [0.85, 0, -0.5], 0.12, 0.15], [[-0.08, 1, -0.12], [-0.85, 0, -0.5], 0.12, 0.15]], head: "down", over: true },
  slump: { chest: [0, -0.06, 0.04, 0.1, 0.24, 0.05], wrists: [[-0.12, 0.46, 0.3], [0.12, 0.46, 0.3]], elbows: DOWN, holds: LAP, head: "down" },
  coil: { chest: [0, -0.06, 0.04, 0, 0.2, 0], wrists: [[-0.17, 0.83, 0.23], [0.17, 0.83, 0.23]], elbows: LOW, holds: FISTS, head: "court" },
  rise: { chest: [0, 0.03, 0, 0, 0.02, 0], wrists: [[-0.34, 1.08, 0.17], [0.34, 1.1, 0.17]], elbows: OUT, holds: FISTS, head: "shout", over: true },
  roar: { chest: [0, 0.06, 0, 0, -0.08, 0], wrists: [[-0.29, 1.33, 0.03], [0.27, 1.35, 0.03]], elbows: OUT, holds: FISTS, head: "shout", over: true },
  punch: { chest: [0, 0.05, 0, -0.15, -0.03, 0.1], wrists: [[-0.2, 0.74, 0.25], [0.24, 1.36, 0.06]], elbows: [[-0.6, -1, -0.2], [1, -0.1, 0.25]], holds: [FISTS[0], FIST_UP], head: "shout", over: true },
  wide: { chest: [0, 0.05, 0, 0, -0.1, 0], wrists: [[-0.5, 1.22, 0.04], [0.49, 1.24, 0.04]], elbows: OUT, holds: OPEN, head: "shout", over: true },
  hug: { chest: [0.03, 0.05, 0, 0.12, 0, -0.09], wrists: [[-0.29, 1.32, 0.04], [0.64, 0.9, 0.1]], elbows: [[-1, -0.1, 0.25], [0.6, -0.6, -0.4]], holds: [FISTS[0], [[0.75, -0.55, 0.35], [0.1, -0.5, -0.85], 0.35, 0.3]], head: "right", over: true },
  sideApart: { chest: [0.01, 0.01, 0, 0.1, 0.02, -0.06], wrists: [[0.13, 0.93, 0.24], [0.42, 1.0, 0.17]], elbows: [[-0.7, -0.8, 0.3], [1, -0.5, 0]], holds: [[[0.42, 0.88, 0.1], [0.88, -0.42, -0.1], 0.05, 0.25], [[-0.1, 1, 0.05], [-0.95, -0.1, 0.25], 0.05, 0.25]], head: "shout" },
  sideTogether: { chest: [0.01, 0.01, 0, 0.12, 0.02, -0.06], wrists: [[0.215, 0.955, 0.225], [0.315, 0.97, 0.2]], elbows: [[-0.7, -0.8, 0.3], [1, -0.5, 0]], holds: [[[0.2, 0.96, 0.1], [0.95, -0.2, -0.1], 0.05, 0.2], [[-0.02, 1, 0.05], [-1, 0, 0.12], 0.05, 0.2]], head: "shout" },
  cup: { chest: [0, 0, 0, 0.08, 0, 0], wrists: [REST_LEFT, [0.2, 0.665, 0.27]], elbows: DOWN, holds: [LAP[0], GRIP], head: "court", prop: ["cup", 1] },
  sip: { chest: [0, 0, 0, 0.05, -0.04, 0], wrists: [REST_LEFT, [0.12, 0.93, 0.27]], elbows: LOW, holds: [LAP[0], [[-0.55, 0.45, 0.7], [-0.75, 0.2, -0.5], 0.55, 0.1]], head: "court", over: true, prop: ["cup", 1] },
  camera: { chest: [0, 0, 0, 0, 0.06, 0], wrists: [[-0.115, 1.05, 0.22], [0.15, 1.05, 0.22]], elbows: LOW, holds: [[[0.35, 0.85, 0.3], [0.85, 0, -0.35], 0.5, 0.1], [[-0.35, 0.85, 0.3], [-0.85, 0, -0.35], 0.5, 0.1]], head: "court", over: true, prop: ["camera"] },
  finger: { chest: [0, 0.02, 0, 0.1, 0, 0.05], wrists: [REST_LEFT, [0.29, 1.2, 0.05]], elbows: [[-0.5, -1, -0.15], [1, -0.1, 0.25]], holds: [LAP[0], [[0.12, 1, 0.05], [-0.1, -0.05, 1], 0, 0]], head: "shout", over: true, prop: ["finger", 1] },
  banner: { chest: [0, 0.04, 0, 0, -0.05, 0], wrists: [[-0.33, 1.27, 0.05], [0.33, 1.29, 0.05]], elbows: OUT, holds: FISTS, head: "shout", over: true, prop: ["towel", 0, 0] },
  swingLeft: { chest: [0, 0.04, 0, 0.1, 0, 0.05], wrists: [[-0.18, 0.76, 0.26], [0.2, 1.36, 0.08]], elbows: [[-0.6, -1, -0.2], [1, -0.1, 0.25]], holds: [FISTS[0], FIST_UP], head: "shout", over: true, prop: ["towel", 1, -1] },
  swingRight: { chest: [0, 0.04, 0, -0.05, 0, -0.03], wrists: [[-0.18, 0.76, 0.26], [0.27, 1.34, 0.08]], elbows: [[-0.6, -1, -0.2], [1, -0.1, 0.25]], holds: [FISTS[0], FIST_UP], head: "shout", over: true, prop: ["towel", 1, 1] },
  read: { chest: [0, -0.02, 0.02, 0, 0.12, 0], wrists: [[-0.12, 0.6, 0.27], [0.12, 0.6, 0.27]], elbows: DOWN, holds: [[[0.35, 0.6, 0.6], [0.9, 0.1, -0.3], 0.6, 0.1], [[-0.35, 0.6, 0.6], [-0.9, 0.1, -0.3], 0.6, 0.1]], head: "down", prop: ["programme"] },
} as const satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;

/** What everybody can do, and what only some have with them: a drink, a camera, a foam finger, a towel, a programme. */
const EVERYBODY = ["rest", "crossed", "chin", "tellLeft", "tellRight", "lean", "tense", "apart", "together", "sideApart", "sideTogether", "crown", "slump", "coil", "rise", "roar", "punch", "wide"] as const satisfies readonly PoseName[];
const EXTRAS: readonly (readonly PoseName[])[] = [["cup", "sip", "hug"], ["cheeks", "camera"], ["finger", "cheeks"], ["banner", "hug"], ["cheeks", "read"], ["swingLeft", "swingRight"]];
export const posesOf = (outfit: number): readonly PoseName[] => [...EVERYBODY, ...(EXTRAS[outfit % EXTRAS.length] ?? [])];
