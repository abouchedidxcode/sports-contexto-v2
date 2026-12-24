import { Vector3 } from "three";
import { FIGURE_HEIGHT, MYSTERY_Z, type Cast } from "../contract";
import type { Show } from "./show";

/** Where the player of the round is this very moment, and how tall. The camera of a solve and of a pass follows it. */
export interface Hero {
  /** The floor under the hips, lifted by a jump. */
  readonly feet: Vector3;
  readonly tall: number;
  /** The ball while it matters, so the picture can keep it. */
  readonly ball: Vector3 | null;
  /** Seconds of stage time until the points, once the finish has begun. Slow motion is measured out with it. */
  readonly scoresIn: number | null;
}

/** The cast may say it every frame. Until it does, the hero is where the mystery player stands. */
interface Telling { readonly hero?: { feet: Vector3; tall: number; ball?: Vector3 | null; scoresIn?: number | null } | null }

export const HERO_SPOT = new Vector3(0, 0, MYSTERY_Z);

export function followHero(show: Show): Hero {
  const cast: Cast & Telling = show.cast;
  return {
    get feet() { return cast.hero?.feet ?? HERO_SPOT; },
    get tall() { return cast.hero?.tall ?? FIGURE_HEIGHT; },
    get ball() { return cast.hero?.ball ?? null; },
    get scoresIn() { return cast.hero?.scoresIn ?? null; },
  };
}
