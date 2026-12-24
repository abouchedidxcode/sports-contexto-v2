import type { Object3D, PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer } from "three";
import type { Palette } from "./palettes";
import type { FigureFactory, Moves } from "./figure";
import type { PaperKit } from "./paper";
import type { Sound } from "./cues";
import type { Quality, StageFrame, StageMood } from "./views";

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
  /** Seconds since the last frame, never slowed by `rate`. Only for the camera and for things that must keep moving in slow motion. */
  readonly real: number;
  /** How many held poses there have been. Pick one of several drawings or wobbles from this, it goes up by one with every step. */
  readonly pose: number;
  /**
   * Hold a new pose from this very frame, such as the moment of contact, instead of waiting for the next twelfth.
   * The pose is held for a full twelfth of a second from here, which is what makes a slap read as a slap.
   */
  strike(): void;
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
  /** Degrees the whole picture is tilted, for a moment that must not stand still. Above 0 its right side sinks. Leave it out for a level picture. */
  roll?: number;
}

/** A direction to look from, without a distance. */
export type Angle = Pick<Shot, "pitch" | "yaw" | "lens" | "roll">;

export interface CameraRig {
  readonly camera: PerspectiveCamera;
  readonly shot: Shot;
  readonly frame: StageFrame;
  /** Glide or cut (`seconds` 0) to a shot. */
  move(shot: Partial<Shot>, seconds: number, options?: MotionOptions): Motion;
  /** Put the camera here now and drop every move in progress. Costs nothing, so an operator can call it every frame. */
  set(shot: Shot): void;
  /** 0 to 1. Decays by itself. Ignored in calm mode. */
  shake(power: number): void;
  /** The closest shot from this angle that keeps every point inside the free part of the window. `margin` is a share of its smaller side. */
  fit(points: readonly Vector3[], angle: Angle, margin?: number): Shot;
  /** A single knock that springs back, for contact. `down` is towards the floor of the picture. Ignored in calm mode. */
  kick(power: number, down?: number, right?: number): void;
  /** World point under a window position, on the plane facing the camera at that depth. */
  worldAt(x: number, y: number, depth: number, into: Vector3): Vector3;
  /** Window position of a world point. */
  screenOf(point: Vector3): { x: number; y: number; depth: number };
}

/**
 * Loads by path under `/collage/`, once each. Missing files give null, never an exception. A texture arrives decoded and already on the
 * graphics card (one upload a frame), so the picture that first shows it does not stumble.
 */
export interface Assets {
  texture(path: string, options?: { colour?: boolean; repeat?: boolean }): Promise<Texture | null>;
  json<T>(path: string): Promise<T | null>;
  /** Forget a texture and free its memory. Asking for it again loads it again. */
  release(path: string): void;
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
  /** Shot clock seconds, heat, pause and typing as the game last reported them. The same object every time, so read it each frame. */
  readonly mood: Readonly<StageMood>;
  /** For parts that print into a texture of their own. Put the render target back to null afterwards and leave every setting as it was. */
  readonly renderer: WebGLRenderer;
  /** Builds and prints bodies. */
  readonly figures: FigureFactory;
  /** Bones and poses. */
  readonly moves: Moves;
  /** Keep drawing every frame for this long. Only needed for movement that does not go through `motions` (a net swinging by its own physics). */
  wake(seconds: number): void;
  /**
   * Draw everything under this object once where nobody sees it, spread over frames, so its programs, geometry and pictures are on the graphics
   * card and showing it later costs nothing. Works while it is hidden. For the next page, the next body, anything that would otherwise pop in.
   */
  warm(root: Object3D): Promise<void>;
  /** Tell somebody that something went wrong and carry on. Repeats are counted, not flooded. */
  report(error: unknown, where: string): void;
}

/** Everything on the stage is updated once a frame, in order: world, cast, paper. */
export interface StagePart {
  readonly root: Object3D;
  update(clock: StageClock): void;
  dispose(): void;
  /** The graphics card forgot everything and is back. Only needed by parts that baked something into a render target. */
  restore?(): void;
}
