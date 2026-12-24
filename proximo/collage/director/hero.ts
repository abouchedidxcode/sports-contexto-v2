import { Vector3 } from "three";
import { FIGURE_HEIGHT, MYSTERY_Z, type Cast } from "../contract";
import { pathOf, standing, type Box, type Crop, type Finish, type Path } from "./path";
import type { Show } from "./show";

/** The player of the round, as far as the camera and the clock care. */
export interface Hero {
  /** From the floor to the hair. */
  readonly tall: number;
  /** What they are going to do, read once and before it happens. */
  readonly path: Path;
  /** The step that is on the stage. */
  readonly step: number;
  /** Seconds of stage time until the points. Null when the cast does not tell which step it is on. */
  readonly scoresIn: number | null;
  /** All the room they need once they are down again and cheering, wherever that is: raised hands and the ball included. */
  staying(crop: Crop): readonly Box[];
}

/** What the cast may tell about whoever is being uncovered, from the first frame of `reveal` on. Without it everybody is filmed like an average player standing still. */
export interface Telling {
  readonly hero?: {
    tall: number;
    /** Null for somebody who is only uncovered, after a pass. */
    finish: Finish | null;
    /** What they do once they are down, or how they stand there after a pass, and where. Known from the start. */
    after?: Finish | null;
    /** The step of the finish that is on the stage right now. 0 until it begins. */
    step: number;
  } | null;
}

const STEPS = 12;
export const HERO_SPOT = new Vector3(0, 0, MYSTERY_Z);

export function followHero(show: Show): Hero {
  const cast: Cast & Telling = show.cast;
  let known: { finish: Finish | null; tall: number; path: Path } | null = null;
  let cheer: { after: Finish; path: Path } | null = null;
  const tall = (): number => cast.hero?.tall ?? FIGURE_HEIGHT;
  const path = (): Path => {
    const finish = cast.hero?.finish ?? null;
    if (!known || known.finish !== finish || known.tall !== tall()) known = { finish, tall: tall(), path: finish ? pathOf(finish) : standing(HERO_SPOT, tall()) };
    return known.path;
  };
  return {
    get tall() { return tall(); },
    get path() { return path(); },
    get step() { return cast.hero?.step ?? 0; },
    staying(crop) {
      const after = cast.hero?.after ?? null;
      if (!after) return [path().body("end", "end", crop)];
      if (cheer?.after !== after) cheer = { after, path: pathOf(after) };
      const ball = cheer.path.ball("start", "end");
      return [cheer.path.body("start", "end", crop), ...(ball ? [ball] : [])];
    },
    get scoresIn() { return cast.hero?.finish ? Math.max(path().marks.points - cast.hero.step, 0) / STEPS : null; },
  };
}
