import type { Zone } from "@/lib/shared/types";
import type { Move, MoveName, Style } from "../contract";
import { randomOf } from "../engine/random";
import type { Person } from "./people";

/** What somebody does with their place on the court. Close ones play above the rim, far ones wait for a bus. Funny out there, never a scolding. */
const ROLES: Record<Exclude<Zone, "target">, readonly MoveName[]> = {
  rim: ["dunk", "block", "tomahawk", "windmill", "layup", "slam"],
  paint: ["stance", "layup", "block", "hook", "dribble"],
  midrange: ["jumper", "stance", "dribble", "spin", "crossed", "bounce"],
  three: ["dribble", "spin", "stand", "hips", "crossed", "stance"],
  deep: ["bounce", "knees", "stand", "hips", "crossed", "think"],
  far: ["shrug", "think", "knees", "spin", "crossed", "hips"],
};
/** Close to the rim everybody shows how they score, further out how they stand about. */
const PLAYING: ReadonlySet<Zone> = new Set(["target", "rim"]);

/** The way somebody plays bends the choice: a giant does not cross over, a small guard does not block at the rim. */
const SUITS: Record<Style, readonly MoveName[]> = {
  handler: ["crossover", "dribble", "spin", "layup", "fingerRoll", "point"],
  shooter: ["jumper", "setShot", "threat", "point"],
  slasher: ["layup", "fingerRoll", "run", "dunk", "crossover"],
  flyer: ["dunk", "tomahawk", "windmill", "run", "armsUp"],
  stopper: ["stance", "slide", "block", "rebound", "crossed"],
  post: ["hook", "rebound", "flex", "stance", "hips"],
  tower: ["block", "hook", "rebound", "slam", "crossed", "bounce"],
};

/** The step at which a move makes the best still picture, counted from one of its beats or from its start. */
const STILL: Partial<Record<MoveName, readonly [beat: keyof Move["beats"] | null, steps: number]>> = {
  dunk: ["slam", -7], slam: ["slam", -3], tomahawk: ["slam", -4], windmill: ["slam", -5], reverse: ["slam", -2],
  block: ["contact", 0], rebound: ["contact", 0], layup: ["release", 0], fingerRoll: ["release", 0], hook: ["release", -1], jumper: ["release", -1], setShot: ["release", -1],
  shrug: [null, 7], bow: [null, 7], point: [null, 8], wave: [null, 6], armsUp: [null, 8], flex: [null, 12], fist: [null, 9], run: [null, 2],
};
/** Poses with a hoop in them. Their body turns by itself, everybody else is turned toward somebody. */
export const AIMED: ReadonlySet<MoveName> = new Set(["point", "jumper", "setShot", "hook", "layup", "fingerRoll", "dunk", "slam", "tomahawk", "windmill", "reverse", "block", "rebound"]);

export function stillOf(move: Move): number {
  const [beat, steps] = STILL[move.name] ?? [null, move.loop ? 0 : Math.round(move.steps * 0.5)];
  const from = beat === null ? 0 : move.beats[beat] ?? Math.round(move.steps * 0.5);
  return Math.min(Math.max(from + steps, 0), move.steps - 1);
}

/** The pose for a guess in this zone. The same player gets the same one in every game, unless somebody close by already has it. */
export function roleFor({ id, look, costume }: Pick<Person, "id" | "look" | "costume">, zone: Zone, taken: readonly MoveName[]): MoveName {
  const own = PLAYING.has(zone) ? costume?.finish : costume?.stance;
  const roles = [...(own ? [own] : []), ...ROLES[zone === "target" ? "rim" : zone]];
  const suited = SUITS[look.style];
  const score = (name: MoveName, i: number): number =>
    randomOf(id, i + 1) + (name === own ? 1.3 : 0) + (suited.includes(name) ? 0.45 : 0) - taken.reduce((sum, other, near) => sum + (other === name ? 2 / (near + 1) : 0), 0);
  let [best, most] = [roles[0] as MoveName, -Infinity];
  roles.forEach((name, i) => { const points = score(name, i); if (points > most) { most = points; best = name; } });
  return best;
}

/** What a body does while it sails to its place. */
export const AIRBORNE: Record<Zone, MoveName> = { target: "dunk", rim: "dunk", paint: "layup", midrange: "block", three: "block", deep: "knees", far: "shrug" };
