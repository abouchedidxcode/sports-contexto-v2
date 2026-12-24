import type { Bones, Move, MoveName, Vec3 } from "../../contract";
import { stillOf } from "../repertoire";
import { FACE, headAt, LEAN, type Seat, type Sitter } from "./plan";
import { CALM, onKneeAs, own, posed, reach } from "./poses";

/** Somebody who needs an attitude for the photo. */
export interface Model extends Sitter {
  bones: Bones;
  /** How they like to stand, when somebody has thought about it. */
  stance: MoveName | null;
  learn(name: MoveName): Move;
}
export interface Attitude { move: Move; step: number; /** What it is called, so that nobody has the same as a neighbour. */ name: string; /** Which way the chest points, see `Cutout.facing`. */ facing: number }

/** Share of their height somebody may lose by bending before it stops being a photo of their face. */
const STOOP = 0.09;
/** Half of a face and what has to stay free around it, in metres. */
const CLEAR = { side: 0.24, above: 0.05, below: 0.02 } as const;

/** Everything about this drawing is on paper and nobody else's face is behind it. */
function fits(model: Model, place: Seat, { move, step, facing }: Attitude, others: readonly { place: Seat; model: Model }[]): boolean {
  const rig = move.pose(step, model.bones);
  const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
  const upright = model.tall - (place.low ? model.kneels : 0);
  if (rig.at.head[1] < upright - FACE - model.bones.neck * 0.2 - upright * STOOP) return false;
  return reach(rig, model.bones).every(({ at: [x, y, z], radius }) => {
    if (y - radius < -0.04) return false;
    const across = x * cos + z * sin;
    const spot: Vec3 = [place.x + across, place.y + y * Math.cos(LEAN), place.z - y * Math.sin(LEAN)];
    return others.every(({ place: seat, model: other }) => {
      const [faceX, hair] = headAt(other, seat);
      const chin = headAt(other, seat, FACE)[1];
      /* The back row looks a little higher from where the camera is. */
      const lift = (place.z - seat.z) * 0.13;
      return Math.abs(spot[0] - faceX) > CLEAR.side + radius || spot[1] - radius > hair + lift + CLEAR.above || spot[1] + radius < chin + lift - CLEAR.below;
    });
  });
}

/**
 * An attitude for each of the seven: their own if it can be done here, otherwise one that suits a photo. Neighbours in the chain and in the row
 * never get the same one, nobody hides a face, and nobody has a hand under the floor.
 */
export function attitudes(models: readonly Model[], seats: readonly Seat[]): Attitude[] {
  const given: Attitude[] = [];
  models.forEach((model, i) => {
    const place = seats[i] as Seat;
    const others = seats.flatMap((other, j) => (j === i ? [] : [{ place: other, model: models[j] as Model }]));
    const near = given.filter((_, j) => Math.abs((seats[j] as Seat).x - place.x) < 1.6).map(({ name }) => name);
    /* Whoever kneels turns towards the middle, with the outer knee on the floor. */
    const inwards = place.x > 0.05 ? -1 : 1;
    const down = inwards > 0 ? "R" : "L";
    const ask = (name: MoveName): Attitude => { const move = model.learn(name); return { move: place.low ? onKneeAs(move, down) : move, step: stillOf(move), name, facing: place.low ? inwards * 0.42 : place.x > 0 ? -0.16 : 0.16 }; };
    const mine: Attitude[] = place.low
      ? [{ move: posed(own.captain(down)), step: 0, name: "captain", facing: inwards * 0.42 }, { move: posed(own.keeper(down)), step: 0, name: "keeper", facing: inwards * 0.42 }]
      : [{ move: posed(own.easy), step: 0, name: "easy", facing: 0 }];
    const start = Math.floor(((i * 5 + 3) % CALM.length));
    const calm = [...CALM.slice(start), ...CALM.slice(0, start)].map(ask);
    const wishes = [...(model.stance ? [ask(model.stance)] : []), ...(place.low ? [...mine, ...calm] : [...calm, ...mine])];
    given.push(wishes.find((wish) => !near.includes(wish.name) && fits(model, place, wish, others)) ?? wishes.find((wish) => fits(model, place, wish, others)) ?? (mine[0] as Attitude));
  });
  return given;
}
