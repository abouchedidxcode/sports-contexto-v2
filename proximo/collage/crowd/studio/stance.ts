import type { Outfit } from "./bodies";
import type { Numbers } from "./darkroom";
import { GARMENTS, PATTERNS } from "./glsl/clothes";
import { PROPS } from "./glsl/props";
import type { Hold, Legs, Pose } from "./poses";
import { add, dot, long, moved, turned, unit, type Point } from "./turns";

/** Turns a pose into joints: where shoulders, elbows and hands end up for one body. */

const REST_CHEST: Point = [0, 0.7, 0];
const PELVIS: Point = [0, 0.36, -0.02];
const CROWN: Point = [0, 0.216, 0.052];
const [UPPER, LOWER] = [0.262, 0.248];
const AT_EASE: Hold = [[0, -0.3, 1], [0, -1, -0.3], 0.3, 0.2];
/** What a picture shows: somebody on a bench, or one part of somebody who is seen from head to toe. */
export const SHOWS = { sitting: 0, above: 1, below: 2, thing: 3 } as const;

export interface Stance { readonly numbers: Numbers; /** Where the head is pinned, in the room. */ readonly neck: Point; readonly roll: number }
export interface Way {
  /** Small changes of its own. Left out, the pose is taken exactly as written. */
  readonly seed?: number;
  /** Where in the weave this shirt was cut from. */
  readonly cloth?: number;
  readonly show?: number;
  readonly legs?: Legs;
  /** Tone of the trousers. */
  readonly trousers?: number;
  /** Size of the head, 1 is what everybody on the benches has. */
  readonly head?: number;
}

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

const TROUSERS: readonly Legs["trousers"][] = ["long", "short", "striped", "skirt"];
const legNumbers = ({ left, right, white, trousers }: Legs): number[] => [
  ...left[0], white ? 1 : 0, ...left[1], left[2], ...right[0], TROUSERS.indexOf(trousers), ...right[1], right[2],
];

export function stanceOf(outfit: Outfit, pose: Pose, { seed, cloth = 0, show = SHOWS.sitting, legs, trousers, head = 1 }: Way): Stance {
  const own = (step: number): number => (seed === undefined ? 0 : (((Math.sin(seed + step * 31.7) * 43758.5453) % 1) + 1) % 1 - 0.5);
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
    const spread = seed !== undefined && Math.abs(goal[0]) > 0.08 ? (width - 1) * 0.12 * Math.sign(goal[0]) : 0;
    const wanted = add(goal, [spread + own(5 + side) * 0.035, own(7 + side) * 0.05, seed !== undefined && goal[1] < 0.9 ? belly * 0.05 : 0]);
    const arm = bend(shoulder, wanted, pose.elbows?.[side] ?? [out * 0.5, -1, 0]);
    const [fingers, palm, curl, open] = pose.holds?.[side] ?? AT_EASE;
    const along = unit(fingers);
    const facing = unit(add(palm, along, -dot(palm, along)));
    joints.push(...shoulder, 0, ...arm.elbow, 0, ...arm.wrist, 0);
    hands.push(...along, curl, ...facing, open);
  }
  const crown = add(neck, CROWN, head);
  const [garment, sleeve, loose] = outfit.wears;
  const [print, size = 0.1, second = 0.85, first = 0.8] = outfit.print ?? ["plain"];
  const [prop, held = 1, turnOfProp = 0] = pose.prop ?? ["none"];
  const { at, way, bent = 0 } = pose.lies ?? { at: [0, 0, 0], way: [0, 0, 1] };
  return {
    neck, roll: sway[2],
    numbers: {
      uShow: show,
      uAllJoints: [...joints, ...hands], uChest: turn, uBuild: outfit.build,
      uArms: [outfit.arms, outfit.who === "man" ? 1.02 : outfit.who === "woman" ? 0.9 : 0.8, legs ? -1 : 1, trousers ?? 0.07 + Math.abs(own(9)) * 0.12],
      uAllLegs: legs ? legNumbers(legs) : new Array<number>(16).fill(0),
      uGarment: [GARMENTS.indexOf(garment), sleeve, loose, cloth], uPattern: [PATTERNS.indexOf(print), size, second, first],
      uProp: [PROPS.indexOf(prop), held, turnOfProp, 0], uPropAt: [...at, 0], uPropWay: [...way, bent], uCrown: crown,
    },
  };
}
