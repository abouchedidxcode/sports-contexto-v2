import type { Outfit } from "./bodies";
import type { Prop } from "./glsl/props";
import type { Head, Sitting, View } from "./heads";
import type { Hold, Legs, Pose } from "./poses";
import type { Point } from "./turns";

/**
 * People who exist in one place only. They stand beside the hoop, larger and sharper than everybody else, photographed from head to toe,
 * black and white except for the thing they brought. Whoever stands on the right of the hoop looks to the left of the picture, so the lamp is in their face.
 */
export interface Guest {
  readonly name: string;
  readonly head: Head;
  readonly outfit: Outfit;
  /** Tone of the trousers. */
  readonly trousers: number;
  readonly stands: Legs;
  readonly leaps?: Legs;
  /** How the head is held. Views left out are taken from `court`. */
  readonly looks: { readonly court: Look } & Partial<Record<View, Look>>;
  readonly poses: Readonly<Record<string, GuestPose>>;
  /** Pictures of things that leave the hand: prop and shape, in the order they are shown. */
  readonly things?: Readonly<Record<string, readonly (readonly [Prop, shape?: number])[]>>;
}
export interface GuestPose extends Pose { /** Where the loose thing is in this pose. */ readonly thing?: Point }
export type Look = Partial<Sitting>;

const HIS = [1.05, 1.05, 1.06] as const;
const HERS = [0.88, 0.78, 0.86] as const;
const KID = [0.76, 0.66, 0.78] as const;

const EASY: Legs = { left: [[-0.12, -0.06, 0.05], [-0.14, -0.48, -0.03], -0.5], right: [[0.13, -0.05, 0.08], [0.2, -0.48, 0.03], 0.35], trousers: "long" };
const WIDE: Legs = { left: [[-0.16, -0.06, 0.05], [-0.24, -0.48, 0], -0.6], right: [[0.15, -0.055, 0.05], [0.25, -0.48, 0], 0.5], trousers: "long" };
const LEAP: Legs = { left: [[-0.16, -0.03, 0.16], [-0.21, -0.36, -0.15], -0.4], right: [[0.19, 0, 0.18], [0.29, -0.29, -0.18], 0.5], trousers: "long" };
const KNEEL_LEFT: Legs = { left: [[-0.3, 0.36, 0.28], [-0.32, -0.038, 0.24], -0.8], right: [[0.11, -0.05, 0.12], [0.31, -0.04, -0.26], 2.2], trousers: "long" };
const KNEEL_RIGHT: Legs = { left: [[-0.11, -0.05, 0.12], [-0.31, -0.04, -0.26], -2.2], right: [[0.3, 0.36, 0.28], [0.32, -0.038, 0.24], 0.8], trousers: "long" };

const POCKET: Hold = [[0.35, -0.9, 0.2], [0.5, 0.1, -0.8], 0.4, 0];
const HANGS: Hold = [[0, -1, 0.1], [-0.9, 0, -0.3], 0.35, 0.1];
const FIST: Hold = [[0.1, 1, 0.1], [0.35, -0.1, 0.9], 1, 0];
const OPEN: Hold = [[0.25, 1, 0.1], [-0.15, -0.05, 1], 0.08, 0.9];
const ON_HEAD: Hold = [[0.72, 0.66, -0.12], [0.5, -0.62, -0.5], 0.3, 0.3];
const FINGER: Hold = [[-0.05, 1, 0.05], [0.15, -0.05, 1], 2, 0];
const OUT_LEFT: Point = [-1, -0.25, 0.2];
const DOWN_LEFT: Point = [-0.6, -1, 0.1];
const DOWN_RIGHT: Point = [0.7, -1, 0];
const OUT_RIGHT: Point = [1, -0.2, 0.15];

const SOLO: Sitting = { yaw: -0.5, pitch: -0.04, roll: 0.04, open: 0, smile: 0.7, shift: [0, 0, 0] };
export const lookOf = (guest: Guest, view: View): Sitting => ({ ...SOLO, ...guest.looks.court, ...guest.looks[view] });

export const GUESTS: readonly Guest[] = [
  {
    name: "spinner",
    head: { skin: 0.42, hair: ["curls", 0.9, 0, 0.07], hat: ["band"], skull: [1.02, 1.04, 0.8, 0.84], features: KID, child: true },
    outfit: { who: "child", build: [0.82, 0.92, 0, 0], arms: 0.74, wears: ["tee", 0.48, 1], print: ["raglan", 0, 0.88, 0.2] },
    trousers: 0.34, stands: { ...EASY, trousers: "short", white: true }, leaps: { ...LEAP, trousers: "short", white: true },
    looks: { court: { yaw: -0.5, pitch: -0.22, roll: 0.1, smile: 0.9 }, right: { yaw: -0.35, pitch: 0.1, roll: -0.05, smile: 1 }, shout: { yaw: -0.3, pitch: -0.34, open: 0.9, smile: 1, shift: [0, 0.01, 0.03] }, down: { yaw: -0.36, pitch: 0.14, roll: -0.12, open: 0.3, smile: -0.4, shift: [0, 0, 0.03] } },
    poses: {
      ease: { chest: [0.01, 0, 0, -0.3, -0.03, -0.05], wrists: [[-0.3, 1.06, 0.14], [0.25, 0.5, 0.03]], elbows: [OUT_LEFT, [1, -0.3, -0.5]], holds: [FINGER, [[-0.6, -0.55, 0.25], [-0.6, 0.3, -0.7], 0.5, 0.1]], head: "court", thing: [-0.28, 1.375, 0.15] },
      hold: { chest: [0, 0, 0, -0.2, 0.05, 0], wrists: [[-0.2, 0.62, 0.23], [0.17, 0.62, 0.27]], elbows: [DOWN_LEFT, DOWN_RIGHT], holds: [[[0.35, 0.35, 0.85], [0.95, 0, -0.35], 0.25, 0.7], [[-0.35, 0.35, 0.85], [-0.95, 0, -0.35], 0.25, 0.7]], head: "right", thing: [-0.02, 0.7, 0.36] },
      up: { chest: [0, 0.04, 0, -0.1, -0.08, 0], wrists: [[-0.3, 1.24, 0.1], [0.26, 1.26, 0.1]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [[[-0.2, 1, 0.1], [0.4, 0.3, 0.8], 0.1, 0.9], OPEN], head: "shout", over: true, thing: [-0.04, 1.66, 0.1] },
      oh: { chest: [0.01, -0.02, 0, -0.1, 0.06, 0.06], wrists: [[-0.17, 1.17, 0.05], [0.3, 0.52, 0.14]], elbows: [OUT_LEFT, [1, -0.4, -0.5]], holds: [ON_HEAD, [[-0.1, -0.75, 0.6], [-0.9, 0.1, -0.2], 0.35, 0.5]], head: "down", over: true, thing: [0.28, 0.6, 0.06] },
    },
    things: { ball: [["ball", 0], ["ball", 0.79], ["ball", 1.57], ["ball", 2.36]] },
  },
  {
    name: "boombox",
    head: { skin: 0.31, hair: ["flattop", 1, 0, 0.05], skull: [1, 1, 1.04, 1.02], features: HIS, glasses: 3 },
    outfit: { who: "man", build: [1, 1, 0, 0], arms: 1, wears: ["open", 1, 0.9], print: ["stripes", 0.12, 0.9, 0.16] },
    trousers: 0.3, stands: { ...WIDE, white: true }, leaps: { ...LEAP, white: true },
    looks: { court: { yaw: -0.4, pitch: -0.05, roll: -0.12, smile: 0.9 }, shout: { yaw: -0.25, pitch: -0.25, open: 0.9, smile: 1, shift: [0, 0.01, 0.03] }, down: { yaw: -0.42, pitch: 0.12, roll: -0.14, open: 0.5, smile: -0.3, shift: [0, 0, 0.03] } },
    poses: {
      ease: { chest: [-0.02, 0, 0, -0.22, 0, 0.05], wrists: [[-0.27, 0.43, 0.06], [0.63, 0.86, 0.06]], elbows: [[-1, -0.5, -0.3], [0.7, -1, 0]], holds: [POCKET, [[0.1, 0.95, 0.1], [-0.3, 0.1, -0.95], 0.5, 0.2]], head: "court", prop: ["boombox", 1, 0.06], lies: { at: [0.42, 1.03, -0.03], way: [-0.22, 0, 1] }, thing: [0.42, 1.24, 0] },
      snap: { chest: [0.01, 0, 0, -0.3, 0, -0.04], wrists: [[-0.33, 0.86, 0.22], [0.64, 0.86, 0.06]], elbows: [DOWN_LEFT, [0.7, -1, 0]], holds: [[[-0.1, 0.9, 0.3], [0.5, -0.2, 0.8], 0.75, 0.2], [[0.1, 0.95, 0.1], [-0.3, 0.1, -0.95], 0.5, 0.2]], head: "court", prop: ["boombox", 1, 0.1], lies: { at: [0.44, 1.03, -0.03], way: [-0.22, 0, 1] }, thing: [0.44, 1.24, 0] },
      up: { chest: [0, 0.05, 0, -0.1, -0.06, 0.04], wrists: [[-0.26, 1.33, 0.05], [0.26, 1.35, 0.05]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [[[0.05, 1, 0], [0.3, 0.1, -0.9], 0.45, 0.2], [[-0.05, 1, 0], [-0.3, 0.1, -0.9], 0.45, 0.2]], head: "shout", over: true, prop: ["boombox", 0, 0.05], lies: { at: [0, 1.6, 0.04], way: [-0.1, -0.1, 1] }, thing: [0, 1.8, 0.04] },
      oh: { chest: [0, -0.02, 0, -0.15, 0.08, 0.04], wrists: [[-0.18, 1.2, 0.05], [0.63, 0.83, 0.06]], elbows: [OUT_LEFT, [0.7, -1, 0]], holds: [ON_HEAD, [[0.1, 0.95, 0.1], [-0.3, 0.1, -0.95], 0.5, 0.2]], head: "down", over: true, prop: ["boombox", 1, -0.05], lies: { at: [0.42, 1.0, -0.03], way: [-0.22, 0, 1] } },
    },
    things: { note: [["note"], ["notes"]] },
  },
  {
    name: "trumpet",
    head: { skin: 0.62, hair: ["short", 0.6, 0, 0.12], hat: ["shako"], skull: [0.95, 1.02, 0.98, 1.05], features: [1.1, 1, 0.95], glasses: 1 },
    outfit: { who: "man", build: [0.92, 0.95, 0, 0], arms: 0.92, wears: ["zip", 1, 0.3], print: ["braid", 0.062, 0.92, 0.2] },
    trousers: 0.16, stands: { ...EASY, trousers: "striped", white: true }, leaps: { ...LEAP, trousers: "striped", white: true },
    looks: { court: { yaw: -0.45, pitch: -0.02, roll: 0.05, smile: 0.8 }, left: { yaw: -0.92, pitch: -0.2, roll: 0, smile: -0.2 }, right: { yaw: -0.92, pitch: -0.5, roll: 0, smile: -0.2 }, down: { yaw: -0.4, pitch: 0.1, roll: -0.12, open: 0.3, smile: -0.4, shift: [0, 0, 0.03] } },
    poses: {
      ease: { chest: [0, 0, 0, -0.3, 0, 0], wrists: [[-0.14, 0.6, 0.24], [0.08, 0.66, 0.26]], elbows: [DOWN_LEFT, DOWN_RIGHT], holds: [[[0.4, 0.4, 0.8], [0.8, -0.3, -0.5], 0.6, 0.1], [[-0.75, 0.2, 0.6], [-0.5, -0.4, -0.75], 0.7, 0.1]], head: "court", prop: ["trumpet"], lies: { at: [0.13, 0.86, 0.22], way: [-0.62, -0.62, 0.45] } },
      play: { chest: [0, 0.01, 0, -0.45, -0.05, 0], wrists: [[-0.33, 0.96, 0.17], [-0.17, 0.96, 0.31]], elbows: [OUT_LEFT, [0.6, -0.9, 0.4]], holds: [[[0.1, 0.75, 0.55], [0.75, -0.3, 0.4], 0.55, 0.1], [[-0.7, 0.55, 0.2], [-0.3, 0.1, -0.9], 0.75, 0.1]], head: "left", over: true, prop: ["trumpet"], lies: { at: [-0.12, 1.05, 0.12], way: [-0.8, 0.2, 0.52] }, thing: [-0.66, 1.2, 0.46] },
      high: { chest: [0, 0.03, -0.02, -0.45, -0.16, 0], wrists: [[-0.33, 1.07, 0.15], [-0.17, 1.07, 0.27]], elbows: [OUT_LEFT, [0.6, -0.9, 0.4]], holds: [[[0.05, 0.9, 0.35], [0.75, -0.3, 0.4], 0.55, 0.1], [[-0.7, 0.65, 0.1], [-0.3, 0.1, -0.9], 0.75, 0.1]], head: "right", over: true, prop: ["trumpet"], lies: { at: [-0.085, 1.15, 0.08], way: [-0.72, 0.56, 0.44] }, thing: [-0.62, 1.48, 0.38] },
      oh: { chest: [0, -0.02, 0, -0.2, 0.08, 0.05], wrists: [[-0.2, 1.22, 0.06], [0.27, 0.45, 0.14]], elbows: [OUT_LEFT, [1, -0.4, -0.3]], holds: [ON_HEAD, [[0, -0.9, 0.3], [-0.9, 0, -0.2], 0.8, 0]], head: "down", over: true, prop: ["trumpet"], lies: { at: [0.32, 0.55, 0.12], way: [-0.2, -0.95, 0.25] } },
    },
    things: { note: [["note"], ["notes"]] },
  },
  {
    name: "popcorn",
    head: { skin: 0.69, hair: ["short", 0.6, 0, 0.2], hat: ["pompom", 0, 0.8], skull: [1.07, 1.02, 1.1, 1], features: [1.2, 1, 1.1], beard: 0.9 },
    outfit: { who: "man", build: [1.1, 1.1, 0.5, 0], arms: 1.08, wears: ["puffer", 1, 0.6], print: ["plain", 0, 0.8, 0.22] },
    trousers: 0.12, stands: WIDE, leaps: LEAP,
    looks: { court: { yaw: -0.42, pitch: 0, roll: 0.08, smile: 0.8 }, right: { yaw: -0.35, pitch: 0.06, roll: 0, open: 0.35, smile: 0.2 }, shout: { yaw: -0.25, pitch: -0.26, open: 1, smile: 1, shift: [0, 0.01, 0.03] }, down: { yaw: -0.3, pitch: 0.1, roll: -0.1, open: 0.7, smile: -0.4, shift: [0, 0, 0.03] } },
    poses: {
      ease: { chest: [0, 0, 0, -0.25, 0.02, 0], wrists: [[-0.07, 0.92, 0.3], [0.24, 0.64, 0.24]], elbows: [[-1, -0.6, 0.1], DOWN_RIGHT], holds: [[[0.45, -0.8, 0.25], [0.2, -0.3, -0.9], 0.45, 0.2], [[-0.9, 0.1, 0.35], [-0.2, 0.3, -0.9], 0.5, 0.2]], head: "court", prop: ["popcorn"], lies: { at: [0.05, 0.71, 0.33], way: [-0.15, 0, 1] } },
      eat: { chest: [0, 0, 0, -0.2, -0.02, 0], wrists: [[-0.13, 0.9, 0.24], [0.24, 0.62, 0.24]], elbows: [[-1, -0.7, 0.1], DOWN_RIGHT], holds: [[[0.25, 0.9, -0.05], [0.4, 0.2, -0.85], 0.75, 0.1], [[-0.9, 0.1, 0.35], [-0.2, 0.3, -0.9], 0.5, 0.2]], head: "right", over: true, prop: ["popcorn"], lies: { at: [0.06, 0.69, 0.33], way: [-0.15, 0, 1] } },
      up: { chest: [0, 0.05, 0, -0.1, -0.08, 0.03], wrists: [[-0.32, 1.3, 0.05], [0.3, 1.27, 0.08]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [FIST, [[-0.35, 0.9, 0.1], [-0.6, -0.2, 0.7], 0.55, 0.1]], head: "shout", over: true, prop: ["popcorn"], lies: { at: [0.27, 1.45, 0.12], way: [-0.3, 0, 1] }, thing: [0.24, 1.72, 0.12] },
      oh: { chest: [0, -0.03, 0, -0.1, 0.1, 0.04], wrists: [[-0.19, 1.2, 0.05], [0.24, 0.6, 0.24]], elbows: [OUT_LEFT, DOWN_RIGHT], holds: [ON_HEAD, [[-0.9, 0.1, 0.35], [-0.2, 0.3, -0.9], 0.5, 0.2]], head: "down", over: true, prop: ["popcorn"], lies: { at: [0.06, 0.67, 0.33], way: [-0.15, 0, 1] } },
    },
    things: { kernels: [["kernels", 0.1], ["kernels", 0.55], ["kernels", 1]] },
  },
  {
    name: "straw",
    head: { skin: 0.34, hair: ["curls", 0.8, 0, 0.05], hat: ["straw", 0.05], skull: [0.96, 0.98, 0.86, 0.94], features: HERS, glasses: 3, earrings: 1.4 },
    outfit: { who: "woman", build: [0.8, 0.88, 0, 0.8], arms: 0.66, wears: ["tank", 0, 0.24], print: ["dots", 0.115, 0.92, 0.1] },
    trousers: 0.2, stands: { ...EASY, trousers: "skirt", white: true }, leaps: { ...LEAP, trousers: "skirt", white: true },
    looks: { court: { yaw: -0.4, pitch: -0.2, roll: 0.08, smile: 1 }, right: { yaw: -0.34, pitch: -0.02, roll: 0.05, smile: -0.3 }, shout: { yaw: -0.25, pitch: -0.3, open: 0.85, smile: 1, shift: [0, 0.01, 0.03] }, down: { yaw: -0.4, pitch: 0.12, smile: -0.2, shift: [0, -0.02, 0.04] } },
    poses: {
      ease: { chest: [0, 0, 0, -0.25, 0, -0.04], wrists: [[-0.2, 0.72, 0.28], [0.28, 0.47, 0.06]], elbows: [DOWN_LEFT, [1, -0.3, -0.4]], holds: [[[0.35, 0.3, 0.75], [0.85, 0.1, -0.3], 0.55, 0.1], [[-0.5, -0.8, 0.2], [-0.6, 0.3, -0.7], 0.4, 0.1]], head: "court", prop: ["soda", 0], lies: { at: [-0.12, 0.78, 0.34], way: [0, 0, 1], bent: 0.05 } },
      sip: { chest: [0, 0, 0, -0.2, 0.03, 0], wrists: [[-0.19, 0.76, 0.26], [0.28, 0.47, 0.06]], elbows: [DOWN_LEFT, [1, -0.3, -0.4]], holds: [[[0.35, 0.35, 0.7], [0.85, 0.1, -0.3], 0.55, 0.1], [[-0.5, -0.8, 0.2], [-0.6, 0.3, -0.7], 0.4, 0.1]], head: "right", over: true, prop: ["soda", 0], lies: { at: [-0.1, 0.8, 0.3], way: [0, 0, 1], bent: 0.03 } },
      up: { chest: [0, 0.05, 0, -0.1, -0.08, 0.04], wrists: [[-0.32, 1.22, 0.1], [0.28, 1.28, 0.06]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [[[0.35, 0.75, 0.3], [0.85, -0.1, -0.2], 0.55, 0.1], OPEN], head: "shout", over: true, prop: ["soda", 0], lies: { at: [-0.25, 1.33, 0.16], way: [0, 0, 1], bent: 0.05 } },
      oh: { chest: [0, -0.02, 0, -0.1, 0.05, 0.05], wrists: [[-0.2, 0.7, 0.28], [0.12, 0.92, 0.22]], elbows: [DOWN_LEFT, [0.8, -0.9, 0.1]], holds: [[[0.35, 0.3, 0.75], [0.85, 0.1, -0.3], 0.55, 0.1], [[-0.25, 1, -0.1], [-0.8, 0, -0.5], 0.2, 0.15]], head: "down", over: true, prop: ["soda", 0], lies: { at: [-0.12, 0.76, 0.34], way: [0, 0, 1], bent: 0.05 } },
    },
  },
  {
    name: "sparkler",
    head: { skin: 0.64, hair: ["straight", 0.5, -0.85, 0.09], skull: [0.92, 0.98, 0.84, 1], features: HERS, earrings: 0.9 },
    outfit: { who: "woman", build: [0.88, 0.94, 0, 0.7], arms: 0.86, wears: ["zip", 1, 1], print: ["block", 0, 0.42, 0.14] },
    trousers: 0.36, stands: { ...EASY, white: true }, leaps: { ...LEAP, white: true },
    looks: { court: { yaw: -0.5, pitch: -0.1, roll: 0.1, smile: 0.9 }, shout: { yaw: -0.3, pitch: -0.3, open: 0.85, smile: 1, shift: [0, 0.01, 0.03] }, down: { yaw: -0.36, pitch: 0.12, roll: 0.12, open: 0.4, smile: -0.4, shift: [0, 0, 0.03] } },
    poses: {
      ease: { chest: [0, 0, 0, -0.3, 0, 0.03], wrists: [[-0.34, 0.98, 0.2], [0.22, 0.45, 0.14]], elbows: [DOWN_LEFT, [1, -0.5, -0.3]], holds: [[[0.2, 0.9, 0.3], [0.7, -0.2, 0.5], 0.95, 0], POCKET], head: "court", prop: ["sparkler", 0], lies: { at: [0, 0, 0], way: [-0.42, 0.88, 0.1] }, thing: [-0.45, 1.33, 0.24] },
      up: { chest: [0, 0.04, 0, -0.15, -0.06, 0.06], wrists: [[-0.38, 1.26, 0.08], [0.26, 1.26, 0.06]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [FIST, FIST], head: "shout", over: true, prop: ["sparkler", 0], lies: { at: [0, 0, 0], way: [-0.6, 0.8, 0] }, thing: [-0.55, 1.6, 0.11] },
      upB: { chest: [0.02, 0.04, 0, -0.1, -0.06, -0.06], wrists: [[-0.14, 1.35, 0.1], [0.34, 1.2, 0.06]], elbows: [OUT_LEFT, OUT_RIGHT], holds: [FIST, FIST], head: "shout", over: true, prop: ["sparkler", 0], lies: { at: [0, 0, 0], way: [0.4, 0.9, 0] }, thing: [0, 1.7, 0.13] },
      oh: { chest: [0, -0.02, 0, -0.2, 0.08, 0.05], wrists: [[-0.32, 0.72, 0.24], [0.17, 1.17, 0.05]], elbows: [DOWN_LEFT, OUT_RIGHT], holds: [[[0.1, 0.6, 0.7], [0.7, -0.2, 0.3], 0.95, 0], [[-0.72, 0.66, -0.12], [-0.5, -0.62, -0.5], 0.3, 0.3]], head: "down", over: true, prop: ["sparkler", 0], lies: { at: [0, 0, 0], way: [-0.75, 0.6, 0.2] }, thing: [-0.51, 0.97, 0.33] },
    },
    things: { star: [["star", 0.2], ["star", 1.3], ["star", 2.5], ["star", 3.9]] },
  },
  {
    name: "press",
    head: { skin: 0.32, hair: ["bun", 1, 0, 0.05], skull: [0.96, 0.98, 0.86, 0.94], features: HERS, earrings: 1.1 },
    outfit: { who: "woman", build: [0.9, 0.94, 0, 0.7], arms: 0.86, wears: ["vest", 1, 0.4], print: ["plain", 0, 0.75, 0.3] },
    trousers: 0.22, stands: { ...KNEEL_LEFT, white: true },
    looks: { court: { yaw: -0.55, pitch: -0.12, roll: 0.04, smile: 0.7 }, right: { yaw: -0.6, pitch: -0.16, roll: 0.03, smile: 0.2 } },
    poses: {
      ease: { chest: [-0.03, 0, 0.04, -0.5, 0.1, 0], wrists: [[-0.2, 0.7, 0.3], [0.05, 0.68, 0.36]], elbows: [DOWN_LEFT, DOWN_RIGHT], holds: [[[0.4, 0.6, 0.5], [0.8, 0, -0.4], 0.5, 0.1], [[-0.5, 0.6, 0.4], [-0.8, 0, -0.4], 0.5, 0.1]], head: "court", prop: ["press", 0, 0], lies: { at: [-0.09, 0.79, 0.4], way: [-0.5, 0.05, 0.86] } },
      aim: { chest: [-0.03, 0, 0.04, -0.5, 0.05, 0], wrists: [[-0.36, 1.2, 0.2], [0.02, 0.96, 0.27]], elbows: [OUT_LEFT, [0.8, -0.9, 0.2]], holds: [FIST, [[-0.6, 0.75, 0.2], [-0.6, 0, -0.75], 0.55, 0.1]], head: "right", over: true, prop: ["press", 0, 1], lies: { at: [-0.12, 1.12, 0.22], way: [-0.56, 0.14, 0.8] }, thing: [-0.36, 1.5, 0.32] },
    },
    things: { flash: [["flash", 0.4], ["flash", 2.1]] },
  },
  {
    name: "pressToo",
    head: { skin: 0.68, hair: ["horseshoe", 0, 0, 0.6], hat: ["flatcap"], skull: [1.04, 1, 0.98, 0.95], features: [1.2, 1.1, 1.05], moustache: true, lines: 0.7 },
    outfit: { who: "man", build: [1.04, 1.05, 0.3, 0], arms: 1, wears: ["shirt", 0.46, 0.7], print: ["pinstripe", 0.05, 0.1, 0.7] },
    trousers: 0.14, stands: KNEEL_RIGHT,
    looks: { court: { yaw: 0.5, pitch: -0.1, roll: -0.04, smile: 0.6 }, right: { yaw: 0.55, pitch: -0.14, roll: -0.03, smile: 0.1 } },
    poses: {
      ease: { chest: [0.03, 0, 0.04, 0.5, 0.1, 0], wrists: [[-0.05, 0.68, 0.36], [0.2, 0.7, 0.3]], elbows: [DOWN_LEFT, DOWN_RIGHT], holds: [[[0.5, 0.6, 0.4], [0.8, 0, -0.4], 0.5, 0.1], [[-0.4, 0.6, 0.5], [-0.8, 0, -0.4], 0.5, 0.1]], head: "court", prop: ["press", 0, 0], lies: { at: [0.09, 0.79, 0.4], way: [0.5, 0.05, 0.86] } },
      aim: { chest: [0.03, 0, 0.04, 0.5, 0.05, 0], wrists: [[-0.02, 0.98, 0.28], [0.36, 1.22, 0.2]], elbows: [[-0.8, -0.9, 0.2], OUT_RIGHT], holds: [[[0.6, 0.75, 0.2], [0.6, 0, -0.75], 0.55, 0.1], [[-0.1, 1, 0.1], [-0.35, -0.1, 0.9], 1, 0]], head: "right", over: true, prop: ["press", 1, 1], lies: { at: [0.12, 1.13, 0.22], way: [0.56, 0.14, 0.8] }, thing: [0.36, 1.52, 0.32] },
    },
    things: { flash: [["flash", 1.2], ["flash", 3.1]] },
  },
];
