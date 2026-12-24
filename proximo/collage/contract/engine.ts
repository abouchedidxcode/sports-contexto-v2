import type { Object3D, PerspectiveCamera, Scene, Texture, Vector3 } from "three";
import type { Palette } from "./palettes";
import type { PaperKit } from "./paper";
import type { Sound } from "./cues";
import type { Quality, StageFrame } from "./views";

/** Stage time. It slows, stops and is stepped by hand for captures, so nothing on the stage may use the wall clock or timers. */
export interface StageClock {
  /** Seconds of stage time so far. */
  readonly now: number;
  /** Seconds since the last frame, already scaled by `rate`. */
  readonly delta: number;
  /** Stage time held in steps of a twelfth of a second. Drive figure poses and hand-made motion from this. */
  readonly step: number;
  /** True on the one frame in which `step` moves on. */
  readonly stepped: boolean;
  /** 1 is normal speed, 0.15 is slow motion. */
  rate: number;
}

export type Ease = (share: number) => number;

/** A running piece of motion. `done` always settles. */
export interface Motion {
  readonly done: Promise<void>;
  /** Jump to the end now, applying the final values. */
  finish(): void;
  /** Stop where it is. */
  cancel(): void;
}

export interface MotionOptions {
  ease?: Ease;
  delay?: number;
  /** Move in twelfths of a second instead of every frame. */
  stepped?: boolean;
  /** Name shared by motions that are hurried or stopped together. */
  group?: string;
}

export interface Motions {
  /** Calls `update` with 0 to 1 over `seconds` of stage time. */
  run(seconds: number, update: (share: number) => void, options?: MotionOptions): Motion;
  wait(seconds: number, group?: string): Motion;
  finishGroup(group: string): void;
  cancelGroup(group: string): void;
  readonly busy: boolean;
}

/** What the camera looks at. The rig keeps `width` by `height` of the world visible inside the part of the window the interface leaves free. */
export interface Shot {
  target: readonly [number, number, number];
  width: number;
  height: number;
  /** Degrees above the floor. */
  pitch: number;
  /** Degrees around the target, positive swings to the right. */
  yaw: number;
  /** Vertical field of view in degrees. Long lenses (20 to 32) keep the collage flat and graphic. */
  lens: number;
}

export interface CameraRig {
  readonly camera: PerspectiveCamera;
  readonly shot: Shot;
  readonly frame: StageFrame;
  /** Glide or cut (`seconds` 0) to a shot. */
  move(shot: Partial<Shot>, seconds: number, options?: MotionOptions): Motion;
  /** 0 to 1. Decays by itself. Ignored in calm mode. */
  shake(power: number): void;
  /** World point under a window position, on the plane facing the camera at that depth. */
  worldAt(x: number, y: number, depth: number, into: Vector3): Vector3;
  /** Window position of a world point. */
  screenOf(point: Vector3): { x: number; y: number; depth: number };
}

/** Loads by path under `/collage/`, once each. Missing files give null, never an exception. */
export interface Assets {
  texture(path: string, options?: { colour?: boolean; repeat?: boolean }): Promise<Texture | null>;
  json<T>(path: string): Promise<T | null>;
  /** Share of everything asked for so far that has arrived, 0 to 1. */
  readonly progress: number;
}

export interface StageContext {
  readonly scene: Scene;
  readonly clock: StageClock;
  readonly motions: Motions;
  readonly rig: CameraRig;
  readonly paper: PaperKit;
  readonly assets: Assets;
  readonly sound: Sound;
  readonly quality: Quality;
  readonly calm: boolean;
  readonly palette: Palette;
  /** Repeatable randomness, 0 to 1. Never call Math.random on the stage. */
  random(): number;
}

/** Everything on the stage is updated once a frame, in order: world, cast, paper. */
export interface StagePart {
  readonly root: Object3D;
  update(clock: StageClock): void;
  dispose(): void;
}
