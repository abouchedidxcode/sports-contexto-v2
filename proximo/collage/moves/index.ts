import type { MoveName, Moves } from "../contract";
import { between } from "./between";
import { bonesFor, STRANGER } from "./bones";
import { dunk, hang, slam } from "./library/rim";
import { block, jumper, layup } from "./library/shots";
import { dribble, hips, shrug, stance, stand } from "./library/standing";
import { cook, type Recipe } from "./recipe";

export { BALL_RADIUS, FOOT, girthOf, HEAD_RISE, SHOULDER_DROP, TOE_HEIGHT, type Girth } from "./bones";
export { emptyRig } from "./rig";

const BOOK: Partial<Record<MoveName, Recipe>> = { stand, hips, stance, shrug, dribble, jumper, layup, block, dunk, slam, hang };
/** What stands in for a move that is not written yet. */
const LATER: Partial<Record<MoveName, Recipe>> = {
  crossed: hips, bounce: stand, knees: stance, wave: shrug, spin: hips, think: hips, crossover: dribble, threat: dribble, run: dribble, slide: stance, setShot: jumper, hook: layup,
  fingerRoll: layup, rebound: block, tomahawk: dunk, windmill: dunk, reverse: dunk, drop: stand, fist: hips, armsUp: shrug, flex: hips, point: hips, clap: stand, bow: stand, team: stand,
};

export function createMoves(): Moves {
  return {
    bonesFor,
    stranger: STRANGER,
    move: (name, options) => cook({ ...(BOOK[name] ?? LATER[name] ?? stand), name }, options),
    between,
  };
}
