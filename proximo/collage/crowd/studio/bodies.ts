import type { Who } from "../print/table";
import type { Numbers } from "./darkroom";
import { PROPS } from "./glsl/body";
import { GARMENTS, PATTERNS, type Garment, type Pattern } from "./glsl/clothes";
import { POSES, type Hold, type Pose, type PoseName } from "./poses";
import { add, dot, long, moved, turned, unit, type Point } from "./turns";

export interface Outfit {
  readonly who: Who;
  /** Width, depth, belly, bust. */
  readonly build: readonly [number, number, number, number];
  readonly arms: number;
  /** Kind, sleeve length (0 none, 0.4 short, 1 to the wrist), how loose. */
  readonly wears: readonly [Garment, number, number];
  /** Print, its size, tone of the second colour (0 black, 1 white). */
  readonly print?: readonly [Pattern, size?: number, second?: number];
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

const REST_CHEST: Point = [0, 0.7, 0];
const PELVIS: Point = [0, 0.36, -0.02];
const CROWN: Point = [0, 0.216, 0.052];
const [UPPER, LOWER] = [0.262, 0.248];
const AT_EASE: Hold = [[0, -0.3, 1], [0, -1, -0.3], 0.3, 0.2];

/** Bends an arm of two bones so that the hand arrives, the elbow pointing the way it is told. */
export function bend(shoulder: Point, wrist: Point, toward: Point): { elbow: Point; wrist: Point } {
  const reach = add(wrist, shoulder, -1);
  const far = Math.min(long(reach), (UPPER + LOWER) * 0.995);
  const way = unit(reach);
  const share = (UPPER ** 2 - LOWER ** 2 + far ** 2) / (2 * far);
  const height = Math.sqrt(Math.max(UPPER ** 2 - share ** 2, 0));
  const side = unit(add(toward, way, -dot(toward, way)));
  return { elbow: add(add(shoulder, way, share), side, height), wrist: add(shoulder, way, far) };
}

export interface Stance { readonly numbers: Numbers; /** Where the head is pinned, in the room. */ readonly neck: Point; readonly roll: number }

/** Joints of one outfit in one pose, ready for the studio. */
export function stance(index: number, name: PoseName): Stance {
  const outfit = OUTFITS[index % OUTFITS.length] as Outfit;
  const pose: Pose = POSES[name];
  const own = (step: number): number => (((Math.sin(index * 7.13 + step * 31.7 + name.length * 3.1) * 43758.5453) % 1) + 1) % 1 - 0.5;
  const [x, y, z, yaw, pitch, roll] = pose.chest ?? [0, 0, 0, 0, 0, 0];
  const [width, , belly] = outfit.build;
  const sway = [yaw + own(1) * 0.16, pitch + own(2) * 0.08, roll + own(3) * 0.1] as const;
  const turn = turned(...sway);
  const chest = add(REST_CHEST, [x + own(4) * 0.02, y, z]);
  const neck = add(chest, moved(turn, [0, 0.225, -0.02]));
  const joints: number[] = [...PELVIS, 0, ...chest, 0, ...neck, 0];
  const hands: number[] = [];
  for (const side of [0, 1] as const) {
    const out = side === 0 ? -1 : 1;
    const goal = pose.wrists[side];
    const lift = Math.max(0, Math.min(1, (goal[1] - 0.95) / 0.35));
    const shoulder = add(chest, moved(turn, [out * (0.202 * width - lift * 0.02), 0.103 + lift * 0.055, -0.014]));
    const spread = Math.abs(goal[0]) > 0.08 ? (width - 1) * 0.12 * Math.sign(goal[0]) : 0;
    const wanted = add(goal, [spread + own(5 + side) * 0.035, own(7 + side) * 0.05, goal[1] < 0.9 ? belly * 0.05 : 0]);
    const arm = bend(shoulder, wanted, pose.elbows?.[side] ?? [out * 0.5, -1, 0]);
    const [fingers, palm, curl, open] = pose.holds?.[side] ?? AT_EASE;
    const along = unit(fingers);
    const facing = unit(add(palm, along, -dot(palm, along)));
    joints.push(...shoulder, 0, ...arm.elbow, 0, ...arm.wrist, 0);
    hands.push(...along, curl, ...facing, open);
  }
  const crown = add(neck, CROWN);
  const [garment, sleeve, loose] = outfit.wears;
  const [print, size = 0.1, second = 0.85] = outfit.print ?? ["plain"];
  const [prop, held = 1, turnOfProp = 0] = pose.prop ?? ["none"];
  return {
    neck, roll: sway[2],
    numbers: {
      uAllJoints: [...joints, ...hands], uChest: turn, uBuild: outfit.build, uArms: [outfit.arms, outfit.who === "man" ? 1.02 : outfit.who === "woman" ? 0.9 : 0.8, 1, 0.07 + Math.abs(own(9)) * 0.12],
      uGarment: [GARMENTS.indexOf(garment), sleeve, loose, (index * 0.381966) % 1], uPattern: [PATTERNS.indexOf(print), size, second, 0.8],
      uProp: [PROPS.indexOf(prop), held, turnOfProp, 0], uCrown: crown,
    },
  };
}
