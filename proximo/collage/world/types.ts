import type { Matrix4, Vector3 } from "three";
import type { Motion, Shot, World } from "../contract";

export type WorldMoment = "corner" | "lift" | "flaps" | "land" | "band" | "stand" | "board" | "net" | "tape" | "upright" | "flat" | "shut";
/** Something that just happened, on the exact frame, for sound and camera. */
export interface WorldBeat { moment: WorldMoment; at: Vector3; power: number }
export type BookState = "cover" | "open" | "finale";

/** What the world offers beyond the contract. */
export interface BookWorld extends World {
  /** The shot that goes with a state, for the window as it is now. */
  shotFor(state: BookState): Shot;
  /** Where the line-up stands at the end: `cast.lineUp(chain, world.lineUpAt)`. */
  readonly lineUpAt: Vector3;
  /** The photo of the seven is taken: one light picture, then its border falls into place. */
  click(): Motion;
  /** Returns a function that stops listening. */
  listen(heard: (beat: WorldBeat) => void): () => void;
  /** Draws the spread of this round ahead of time, a little every frame. Settles when showing it costs nothing any more. */
  prepare(round: number): Promise<void>;
  /** The frame of the page at a point of the old floor while it turns: x right, y out of the paper, z toward the free edge. */
  carry(x: number, z: number, into: Matrix4): Matrix4;
}
