import type { Object3D, Vector3 } from "three";
import type { StageContext, StagePart } from "./engine";
import type { Quat } from "./figure";
import type { Palette } from "./palettes";
import type { CrowdMood } from "./show";

/** Board, rim, net and stand. The middle of the rim is at (0, RIM_HEIGHT, 0). The world owns it and passes its calls on. */
export interface Hoop extends StagePart {
  dress(palette: Palette, round: number): void;
  /** Pop-up: 0 folded flat into the page, 1 standing. */
  rise(share: number): void;
  /** Ball through the net, 0 to 1. */
  swish(power: number): void;
  /** Something hit the rim or the board, at this point if known. */
  rattle(power: number, at?: Vector3): void;
  /** Somebody hangs on the rim: it bends, the board leans, the net follows. 0 to 1. */
  pull(amount: number): void;
}

/** Fans in the stands. The world owns it and passes its calls on. */
export interface Crowd extends StagePart {
  /** Fill the stands: round 1 a handful of people, round 7 a full house. */
  dress(palette: Palette, round: number): void;
  /** 0 folded flat, 1 standing. Rows come up one after another. */
  rise(share: number): void;
  mood(mood: CrowdMood, power?: number): void;
  /** Shot clock pressure, 0 to 1. */
  heat(level: number): void;
  /** Somebody touched the stands here: the people around it hop up, neighbours a moment later. */
  poke?(at: Vector3): void;
}

/** A paper basketball: a cut-out that is printed again for every turn. */
export interface Ball {
  readonly object: Object3D;
  readonly radius: number;
  /** Put it here with this turn. Call once per held pose. */
  place(at: Vector3, turn: Quat): void;
  /** Ink speed lines behind it, 0 to 1. */
  streak(amount: number): void;
  dispose(): void;
}

export type CreateHoop = (stage: StageContext) => Hoop;
export type CreateCrowd = (stage: StageContext) => Crowd;
export type CreateBall = (stage: StageContext) => Ball;
