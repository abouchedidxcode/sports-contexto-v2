import { Vector3 } from "three";
import { RIM_HEIGHT, type MoveName } from "../../contract";
import type { Finish, Marks } from "../../director/path";
import { STEP_SECONDS } from "../../engine/clock";
import { mannerOf } from "../../moves";
import type { Act } from "../act";
import type { Hands } from "../hands";
import type { CastMoment } from "../moments";
import type { Star } from "./star";

const RIM = new Vector3(0, RIM_HEIGHT, 0);
const hand = new Vector3();

/** How the points are made. It decides what answers them: the iron, the net, or nothing but a hand. */
type Way = "iron" | "net" | "hand";
const IRON: ReadonlySet<MoveName> = new Set(["dunk", "slam", "tomahawk", "windmill", "reverse", "hang"]);
const HAND: ReadonlySet<MoveName> = new Set(["block", "rebound"]);
export function wayOf(name: MoveName): Way { const { like } = mannerOf(name); return IRON.has(like) ? "iron" : HAND.has(like) ? "hand" : "net"; }

/** The moments of a finish in the order in which they happen. A shot comes down through the net after the shooter has landed. */
export function momentsOf(marks: Marks): readonly (readonly [moment: CastMoment, step: number])[] {
  const moments: (readonly [CastMoment, number])[] = [["crouch", marks.start], ["takeoff", marks.leave], ["hang", marks.top], ["slam", marks.points], ["land", marks.land]];
  return moments.sort(([, one], [, two]) => one - two);
}

/** They score the way they would. Every drawing is held for a twelfth of a second, and everything that answers it answers in the very frame. */
export async function score(act: Act, { stage, world, teller }: Hands, star: Star, { move, bones }: Finish, marks: Marks): Promise<void> {
  const moments = momentsOf(marks);
  const last = marks.end;
  const id = star.answer.id;
  let told = 0;

  const answer = (moment: CastMoment): void => {
    const { actor, feet } = star;
    if (moment === "crouch") { teller.tell("crouch", feet, 0.7, id); return; }
    if (moment === "takeoff") { stage.paper.burst("dust", feet, { count: 7, power: 0.5, up: 0.15, spread: 1 }); teller.tell("takeoff", feet, 1, id); return; }
    if (moment === "hang") { teller.tell("hang", feet, 1, id); return; }
    stage.clock.strike();
    if (moment === "land") {
      world.stomp(feet, 0.45 + bones.mass * 0.55);
      stage.paper.burst("dust", feet, { count: 10 + Math.round(bones.mass * 12), power: 0.55 + bones.mass * 0.45, up: 0.2, spread: 1 });
      actor.spring(1 + bones.mass * 1.4);
      actor.jolt(0.8, 1.6 + bones.mass);
      teller.tell("land", feet, bones.mass, id);
      return;
    }
    const way = wayOf(move.name);
    const wrist = actor.shown?.at.wristR;
    const at = way === "hand" && wrist ? hand.set(...wrist).add(feet) : RIM;
    if (way === "iron") world.rattle(1);
    if (way !== "hand") world.swish(1);
    else stage.paper.burst("dots", at, { count: 24, power: 1, up: 0.5, spread: 1, tints: [stage.palette.spot1, stage.palette.spot2, stage.palette.ink] });
    teller.tell("slam", at, 1, id);
  };

  await act.run(last * STEP_SECONDS, (share) => {
    const step = share * last;
    star.telling.step = step;
    star.play(move, step, step > marks.leave && step < marks.land);
    for (let next = moments[told]; next && step >= next[1] - 1e-4; next = moments[told]) { told += 1; answer(next[0]); }
  }, { stepped: false });
}
