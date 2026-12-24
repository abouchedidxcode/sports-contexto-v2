import type { HandShape, Vec3 } from "../contract";
import type { V3 } from "./math";

/**
 * What a pose asks for. Directions and places are written as [out, up, front]: `out` is away from the middle of the body on that side, so the
 * same words work for both hands and both feet.
 */
export interface HandGoal {
  /**
   * shoulder: `at` from the shoulder, in arm lengths. chest: from the chest joint, in shoulder widths, turning with the chest.
   * hip, knee, ball, world: the palm lies on that surface. `at` is the direction from its middle to the palm (hip, knee, ball) or a place on
   * the court in metres, not mirrored (world).
   */
  on: "shoulder" | "chest" | "hip" | "knee" | "ball" | "world";
  at: Vec3;
  /** Where the fingers point. Null follows the forearm. */
  fingers: Vec3 | null;
  /** Where the palm looks. Null is the natural turn of the forearm. */
  palm: Vec3 | null;
  /** Where the elbow points. Null lets it hang naturally. */
  elbow: Vec3 | null;
  shape: HandShape;
}

export interface FootGoal {
  /** True: the ball of the foot stands at `at` on the court, in metres. False: the ankle hangs at `at` from the hip joint, in leg lengths [out, up, front]. */
  floor: boolean;
  at: Vec3;
  /** Degrees the toes turn out. */
  yaw: number;
  /** On the floor: degrees the heel is up (minus: the toes are up). In the air: degrees the toes point away from the shin. */
  heel: number;
  /** Degrees the sole tips to the outer edge. */
  roll: number;
  /** Where the knee points. Null is over the toes. */
  knee: Vec3 | null;
}

export interface BallGoal {
  /** L, R: in the palm of that hand. both: between the hands, at `at` from the chest joint in shoulder widths, turning with the chest. court: at `at` in metres. */
  on: "L" | "R" | "both" | "court";
  at: Vec3;
  /** Turns of the ball so far, in degrees, around the axis from left to right. Minus is backspin seen from the shooter. */
  roll: number;
  held: boolean;
}

export type HandMore = Partial<Pick<HandGoal, "fingers" | "palm" | "elbow" | "shape">>;
const NONE: Vec3 = [0, 0, 0];
const hand = (on: HandGoal["on"], at: Vec3, more: HandMore = {}): HandGoal => ({ on, at, fingers: null, palm: null, elbow: null, shape: "relaxed", ...more });

/** The hand somewhere in the air, from the shoulder in arm lengths. */
export const air = (out: number, up: number, front: number, more?: HandMore): HandGoal => hand("shoulder", [out, up, front], more);
/** The hand in front of the chest, from the chest joint in shoulder widths. */
export const near = (out: number, up: number, front: number, more?: HandMore): HandGoal => hand("chest", [out, up, front], more);
export const onHip = (more?: HandMore): HandGoal => hand("hip", [1, 0.1, 0.05], { fingers: [-0.35, -0.35, 1], shape: "flat", elbow: [1, 0, -0.35], ...more });
export const onKnee = (more?: HandMore): HandGoal => hand("knee", [0.25, 0.8, 0.6], { fingers: [-0.5, -0.45, 0.5], shape: "flat", elbow: [1, 0.1, -0.1], ...more });
/** A palm on the ball, seen from the middle of the ball. */
export const onBall = (out: number, up: number, front: number, more?: HandMore): HandGoal => hand("ball", [out, up, front], { shape: "hold", ...more });
export const onCourt = (at: Vec3, more?: HandMore): HandGoal => hand("world", at, more);

export type FootMore = Partial<Pick<FootGoal, "roll" | "knee">>;
export const flying = (out: number, up: number, front: number, toes = 25, yaw = 6, more: FootMore = {}): FootGoal => ({ floor: false, at: [out, up, front], yaw, heel: toes, roll: 0, knee: null, ...more });

export const palmed = (side: "L" | "R", roll = 0): BallGoal => ({ on: side, at: NONE, roll, held: true });
export const gripped = (out: number, up: number, front: number, roll = 0): BallGoal => ({ on: "both", at: [out, up, front], roll, held: true });
export const loose = (at: Vec3 | V3, roll = 0): BallGoal => ({ on: "court", at: [at[0], at[1], at[2]], roll, held: false });
