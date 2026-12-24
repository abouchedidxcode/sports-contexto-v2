import { Vector3 } from "three";
import { FIGURE_HEIGHT, MYSTERY_Z, type Cast } from "../contract";
import { pathOf, standing, type Finish, type Path } from "./path";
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
}

/** What the cast may tell about whoever is being uncovered, from the first frame of `reveal` on. Without it everybody is filmed like an average player standing still. */
export interface Telling {
  readonly hero?: {
    tall: number;
    /** Null for somebody who is only uncovered, after a pass. */
    finish: Finish | null;
    /** The step of the finish that is on the stage right now. 0 until it begins. */
    step: number;
  } | null;
}

const STEPS = 12;
export const HERO_SPOT = new Vector3(0, 0, MYSTERY_Z);

export function followHero(show: Show): Hero {
  const cast: Cast & Telling = show.cast;
  let known: { finish: Finish | null; tall: number; path: Path } | null = null;
  const tall = (): number => cast.hero?.tall ?? FIGURE_HEIGHT;
  return {
    get tall() { return tall(); },
    get path() {
      const finish = cast.hero?.finish ?? null;
      if (!known || known.finish !== finish || known.tall !== tall()) known = { finish, tall: tall(), path: finish ? pathOf(finish) : standing(HERO_SPOT, tall()) };
      return known.path;
    },
    get step() { return cast.hero?.step ?? 0; },
    get scoresIn() { return cast.hero?.finish ? Math.max(this.path.marks.points - cast.hero.step, 0) / STEPS : null; },
  };
}
