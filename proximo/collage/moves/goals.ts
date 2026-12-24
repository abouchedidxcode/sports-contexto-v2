import type { HandShape, Side, Vec3 } from "../contract";
import type { V3 } from "./math";

/**
 * What a pose asks for. Directions are written as [out, up, front]: `out` is away from the middle of the body on that side, so the same words
 * work for both hands and both feet. `front` is where the page is headed (`page.head`), towards the viewer unless said otherwise.
 */
export interface HandGoal {
  /**
   * shoulder: `at` from the shoulder, in arm lengths. chest: from the chest joint, in shoulder widths, turning with the chest.
   * hip, knee, ball, court: the palm lies on that surface. `at` is the direction from its middle to the palm (hip, knee, ball) or a place on
   * the court in metres (court). thigh: on the outside of the shorts, `at` slides the palm along and around the thigh. arm: on the other forearm.
   */
  on: "shoulder" | "chest" | "hip" | "knee" | "thigh" | "ball" | "court" | "arm";
  at: Vec3;
  /** Where the fingers point. Null follows the forearm. */
  fingers: Vec3 | null;
  /** Where the palm looks. Null is the natural turn of the forearm. */
  palm: Vec3 | null;
  /** Where the elbow points. Null lets it hang naturally. */
  elbow: Vec3 | null;
  /** Fingers and palm turn with the chest instead of standing still in the picture. */
  rides: boolean;
  /** The hand may disappear behind the photo head. Otherwise it is kept beside it. */
  behind: boolean;
  shape: HandShape;
}

export interface FootGoal {
  /** True: the ball of the foot stands at `at` on the court, in metres. False: the ankle hangs at `at` from the hip joint, in leg lengths [out, up, front]. */
  floor: boolean;
  at: Vec3;
  /** Degrees the toes turn out, on the floor measured from the viewer. */
  yaw: number;
  /** On the floor: degrees the heel is up (minus: the toes are up). In the air: degrees the toes point away from the shin. */
  heel: number;
  /** Degrees the sole tips to the outer edge. */
  roll: number;
  /** Where the knee points. Null is over the toes. */
  knee: Vec3 | null;
}

export interface BallGoal {
  /**
   * L, R: in the palm of that hand. tipL, tipR: turning on that fingertip. both: between the hands, at `at` from the chest joint in shoulder widths,
   * turning with the chest. hipL, hipR: against that hip, `at` in metres away from it. court: at `at` in metres.
   */
  on: Side | "tipL" | "tipR" | "both" | "hipL" | "hipR" | "court";
  at: Vec3;
  /** Degrees the ball has turned so far around `axis`. */
  roll: number;
  axis: Vec3;
  held: boolean;
}

/** The page fills in what depends on the side of the body, the heading and the size. */
export interface Ground { readonly heading: number; readonly leg: number; readonly root: readonly [number, number] }
export type Hand = (side: Side, ground: Ground) => HandGoal;
export type Foot = (side: Side, ground: Ground) => FootGoal;

const RAD = Math.PI / 180;
/** Shares of the limb that belong to the upper bone, see `bonesFor`. */
export const UPPER_ARM = 0.535;
export const UPPER_LEG = 0.45 / 0.882;
const NONE: Vec3 = [0, 0, 0];

/** Turns [out, up, front] from the heading into the picture. */
export function headed(way: Vec3, side: Side, heading: number): Vec3 {
  if (heading === 0) return way;
  const sign = side === "L" ? 1 : -1;
  const [x, z] = [way[0] * sign, way[2]];
  const [s, c] = [Math.sin(heading * RAD), Math.cos(heading * RAD)];
  return [(x * c + z * s) * sign, way[1], -x * s + z * c];
}
const long = (way: Vec3): Vec3 => { const size = Math.hypot(way[0], way[1], way[2]) || 1; return [way[0] / size, way[1] / size, way[2] / size]; };
const joined = (upper: Vec3, lower: Vec3, share: number): Vec3 => { const [a, b] = [long(upper), long(lower)]; return [0, 1, 2].map((i) => (a[i] as number) * share + (b[i] as number) * (1 - share)) as unknown as Vec3; };
const parallel = (one: Vec3, two: Vec3): boolean => { const [a, b] = [long(one), long(two)]; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9985; };

/** The way a hanging limb points after it swung `front` degrees forward and `out` degrees to the side. 180 is straight up. */
export const swing = (front: number, out = 0): Vec3 => [Math.sin(out * RAD) * Math.cos(front * RAD), -Math.cos(out * RAD) * Math.cos(front * RAD), Math.sin(front * RAD)];

export type HandMore = Partial<Pick<HandGoal, "fingers" | "palm" | "elbow" | "shape" | "rides" | "behind">> & {
  /** Read everything as directions in the picture, whatever the heading. */
  still?: boolean;
};
const hand = (on: HandGoal["on"], at: Vec3, more: HandMore, turnAt: boolean): Hand => (side, { heading }) => {
  const { still = false, ...rest } = more;
  const goal: HandGoal = { on, at: turnAt && !still ? headed(at, side, heading) : at, fingers: null, palm: null, elbow: null, rides: false, behind: false, shape: "relaxed", ...rest };
  if (heading !== 0 && !still && !goal.rides) for (const name of ["fingers", "palm", "elbow"] as const) { const way = goal[name]; if (way) goal[name] = headed(way, side, heading); }
  return goal;
};

/** Draw an arm with two strokes: where the upper arm points and where the forearm points. */
export const arm = (upper: Vec3, lower: Vec3, more: HandMore = {}): Hand => hand("shoulder", joined(upper, lower, UPPER_ARM), { elbow: parallel(upper, lower) ? null : long(upper), ...more }, true);
/** An arm that just hangs: a little away from the ribs, a little bent. */
export const dangle = (front = 4, out = 14, bend = 16, more: HandMore = {}): Hand => arm(swing(front, out), swing(front + bend, out * 0.35), more);
/** The hand somewhere in the air, from the shoulder in arm lengths, elbow wherever it falls. */
export const air = (out: number, up: number, front: number, more: HandMore = {}): Hand => hand("shoulder", [out, up, front], more, true);
/** The hand in front of the chest, from the chest joint in shoulder widths. Moves and turns with the chest. */
export const near = (out: number, up: number, front: number, more: HandMore = {}): Hand => hand("chest", [out, up, front], { rides: true, ...more }, false);
/** `at` is [out, up, front] in shares of the waist: half its width, the height of the pelvis, half its depth. */
export const onHip = ({ at = [1, 0.1, 0.05], ...more }: HandMore & { at?: Vec3 } = {}): Hand => hand("hip", at, { fingers: [-0.35, -0.35, 1], shape: "flat", elbow: [1, 0, -0.35], ...more }, false);
/** Knuckles or palm on the side of the shorts. `down` 0 is the hip, 1 the knee. */
export const onThigh = (down: number, front: number, more: HandMore = {}): Hand => hand("thigh", [front, down, 0], { fingers: [0, -1, 0.3], shape: "flat", ...more }, false);
export const onKnee = (more: HandMore = {}): Hand => hand("knee", [0.25, 0.8, 0.6], { fingers: [-0.5, -0.45, 0.5], shape: "flat", elbow: [1, 0.1, -0.1], ...more }, false);
/** On the other forearm. `along` 0 is the elbow, 1 the wrist. */
export const onArm = (along: number, more: HandMore = {}): Hand => hand("arm", [0, along, 0], { shape: "flat", ...more }, false);
/** A palm on the ball, seen from the middle of the ball. */
export const onBall = (out: number, up: number, front: number, more: HandMore = {}): Hand => hand("ball", [out, up, front], { shape: "hold", ...more }, true);
export const onCourt = (at: Vec3, more: HandMore = {}): Hand => hand("court", at, more, false);

export type FootMore = Partial<Pick<FootGoal, "roll" | "knee">>;
const foot = (goal: FootGoal, side: Side, heading: number): FootGoal => (heading === 0 || !goal.knee ? goal : { ...goal, knee: headed(goal.knee, side, heading) });
/** A free leg with two strokes: thigh and shin. `toes` are degrees the foot points away from the shin (0 is a right angle, 50 a ballet dancer). */
export const leg = (thigh: Vec3, shin: Vec3, toes = 30, more: FootMore = {}): Foot => (side, { heading }) =>
  foot({ floor: false, at: headed(joined(thigh, shin, UPPER_LEG), side, heading), yaw: 4, heel: toes, roll: 0, knee: parallel(thigh, shin) ? null : long(thigh), ...more }, side, heading);
export const flying = (out: number, up: number, front: number, toes = 25, yaw = 6, more: FootMore = {}): Foot => (side, { heading }) =>
  foot({ floor: false, at: headed([out, up, front], side, heading), yaw, heel: toes, roll: 0, knee: null, ...more }, side, heading);
/** The ball of the foot on the floor, `out` and `front` from the root in leg lengths. `yaw` turns the toes out from the heading. */
export const plant = (out: number, front: number, yaw = 14, heel = 0, more: FootMore = {}): Foot => (side, { heading, leg: size, root }) => {
  const sign = side === "L" ? 1 : -1;
  const way = headed([out, 0, front], side, heading);
  return foot({ floor: true, at: [root[0] + sign * way[0] * size, 0, root[1] + way[2] * size], yaw: yaw + heading * sign, heel, roll: 0, knee: null, ...more }, side, heading);
};
/** The same footprint wherever the page is: as if it was written from the starting place, looking at the viewer. */
export const fixed = (print: Foot): Foot => (side, { leg: size }) => print(side, { heading: 0, leg: size, root: [0, 0] });
/** The ball of the foot at a place on the court, in metres. */
export const stood = (x: number, z: number, yaw = 14, heel = 0, more: FootMore = {}): Foot => (side, { heading }) =>
  foot({ floor: true, at: [x, 0, z], yaw: yaw + heading * (side === "L" ? 1 : -1), heel, roll: 0, knee: null, ...more }, side, heading);

const ACROSS: Vec3 = [1, 0, 0];
export const palmed = (side: Side, roll = 0, axis: Vec3 = ACROSS): BallGoal => ({ on: side, at: NONE, roll, axis, held: true });
export const onTip = (side: Side, roll = 0): BallGoal => ({ on: side === "L" ? "tipL" : "tipR", at: NONE, roll, axis: [0, 1, 0], held: true });
export const gripped = (out: number, up: number, front: number, roll = 0): BallGoal => ({ on: "both", at: [out, up, front], roll, axis: ACROSS, held: true });
/** Clamped between forearm and hip. `out` metres of air between them, `up` and `front` from the middle of the hips. */
export const onSide = (side: Side, out: number, up: number, front: number): BallGoal => ({ on: side === "L" ? "hipL" : "hipR", at: [out, up, front], roll: 20, axis: ACROSS, held: true });
/** At an exact place on the court while hands lie on it, for the last centimetres to the rim. */
export const heldAt = (at: Vec3 | V3, roll = 0): BallGoal => ({ on: "court", at: [at[0], at[1], at[2]], roll, axis: ACROSS, held: true });
export const loose = (at: Vec3 | V3, roll = 0, axis: Vec3 = ACROSS): BallGoal => ({ on: "court", at: [at[0], at[1], at[2]], roll, axis, held: false });
