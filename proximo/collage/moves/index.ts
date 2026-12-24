import type { MoveName, Moves } from "../contract";
import { between } from "./between";
import { bonesFor, STRANGER } from "./bones";
import { behind, crossed, hero, hips, knees, oneHip, onHead, overShoulder, sleeve, slouch, stand, think, tug, wipe } from "./library/attitudes";
import { armsUp, clap, flex, roof, team, wave } from "./library/cheers";
import { swat, wag } from "./library/denial";
import { euroStep, fingerRoll, steal } from "./library/drives";
import { doubleClutch, tomahawk, windmill } from "./library/fliers";
import { tiptoe } from "./library/giants";
import { offTheGlass } from "./library/glass";
import { ballHip, callIt, holdLow, hug, palmBall, spin, threat } from "./library/holding";
import { hook } from "./library/hooks";
import { bow, fist, rev, shrug } from "./library/joy";
import { babyHook, bank, deepThree, fadeaway, jumper, oneLeg, setShot } from "./library/marksmen";
import { oneHander, reach, reverse, slam } from "./library/power";
import { hang } from "./library/rim";
import { highJumper } from "./library/shooters";
import { layup } from "./library/shots";
import { killerCross, pullUp, stepBack } from "./library/pullups";
import { bounce, crossover, dribble, stance } from "./library/ready";
import { blow, brush, ear, myHouse, point, shimmy, silencer, temple, yap } from "./library/talk";
import { cook, type Recipe } from "./recipe";

export { BALL_RADIUS, FOOT, girthOf, HEAD_RISE, SHOULDER_DROP, TOE_HEIGHT, type Girth } from "./bones";
export { emptyRig } from "./rig";

const BOOK: Partial<Record<MoveName, Recipe>> = {
  stand, hips, crossed, knees, spin, think, oneHip, hero, tug, slouch, behind, onHead, sleeve, wipe, overShoulder, palmBall, ballHip, holdLow, hug, callIt, threat,
  stance, bounce, dribble, crossover, jumper, stepBack, killerCross, pullUp, setShot, fadeaway, oneLeg, bank, deepThree, hook, babyHook, fingerRoll, euroStep, steal, layup, slam, tomahawk, windmill, oneHander, reach, reverse, hang, highJumper, doubleClutch, offTheGlass, swat, tiptoe, shrug, fist, bow, wag, rev,
  armsUp, clap, flex, roof, team, wave, blow, brush, ear, myHouse, point, shimmy, silencer, temple, yap,
};
/** What stands in for a move that is not written yet. */
const LATER: Partial<Record<MoveName, Recipe>> = {
  slide: stance, dunk: doubleClutch, block: swat, rebound: swat, run: dribble, drop: stand,
};

const recipeOf = (name: MoveName): Recipe => BOOK[name] ?? LATER[name] ?? stand;

/** What others want to know about a move without playing it: where to put it, how to film it, which drawing to print when there is only one. */
export interface Manner {
  /** The plain move it belongs to. A table that does not know a name can look this one up. */
  readonly like: MoveName;
  /** The step of the drawing that stands for the whole move. */
  readonly still: number;
  /** Has a hoop in it and turns towards it by itself: give it the rim and let the cut-out face the viewer. */
  readonly aimed: boolean;
}
export function mannerOf(name: MoveName): Manner {
  const { like = name, still = 0, travels = false } = recipeOf(name);
  return { like, still, aimed: travels };
}

export function createMoves(): Moves {
  return {
    bonesFor,
    stranger: STRANGER,
    move: (name, options) => cook({ ...recipeOf(name), name }, options),
    between,
  };
}
