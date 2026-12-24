import { Vector3 } from "three";
import { MYSTERY_Z, RIP } from "../../contract";
import { greetFor, TIMING } from "../../director/timing";
import { STEP_SECONDS } from "../../engine/clock";
import { clamp01, mix, snap } from "../../engine/ease";
import { perform, signal, type Act } from "../act";
import type { Actor } from "../actor";
import { sailTo, SAILS, skyFor, type Route } from "../flight";
import type { Stranger } from "../mystery/stranger";
import { TUNING } from "../tuning";
import { PATIENCE, type Ending, type Uncovering } from "./ending";
import { score } from "./score";
import type { Star } from "./star";

const { solve: LENGTH } = TIMING;
/** The last guess lies this far in front of the black paper when it hits. */
const ON_TOP = 0.13;
/** The ball is on its way for this long before the first drawing that holds it. */
const PASSED = 0.34;
/** How much they swell under the paper while it cracks, and the share of the rip after which they stand there at full size. */
const SWELL = { cracked: 0.14, grown: 0.34 } as const;
const heart = new Vector3();

/**
 * The last guess flies at the mystery player and fits. The black paper cracks where it hit, and the real one bursts out of it at full size and
 * in full colour. Then they score the way they would.
 */
export function solve({ hands, star, stranger, thrown, others }: Ending): Uncovering {
  const { stage, world, teller } = hands;
  const [free, joy] = [signal(), signal()];
  const { finish, after } = star.telling;
  const { id } = star.answer;

  const play = perform(stage, "solve", async (act) => {
    act.finally(() => { thrown?.dispose(); stranger.vanish(); star.settle(); free.give(); joy.give(); });
    const jobs = [() => star.draw(), () => star.wrap("hit"), () => void stage.warm(star.root)];
    if (thrown && !stage.calm) {
      teller.tell("throw", thrown.object.position, 1, id);
      /* While everybody watches the last guess fly, the real one is drawn and covered. One thing in a frame, so no frame is late. */
      await fly(act, hands, thrown, stranger.tall, (share) => { if (share > 0.12) jobs.shift()?.(); });
    }
    for (const job of jobs) job();

    stage.clock.strike();
    stranger.vanish();
    star.appear();
    star.heart(heart);
    world.stomp(star.feet, 1);
    others("blast");
    stranger.unpin(star.root, "blown");
    teller.tell("hit", heart, 1, id);
    if (!stage.calm) {
      await act.hold(1);
      thrown?.dispose();
      await act.run(LENGTH.crack - STEP_SECONDS, (share) => { star.rip(share * RIP.cracked); star.grow(share * SWELL.cracked); });
      await act.until(star.photo, PATIENCE);
      const greet = greetFor((star.marks?.leave ?? 9) * STEP_SECONDS);
      const ball = perform(stage, "wait for the ball", async (other) => { await other.wait(LENGTH.rip + greet - STEP_SECONDS - PASSED); await star.catch(PASSED)?.done; });
      act.finally(() => ball.finish());
      await act.run(LENGTH.rip, (share) => { star.rip(mix(RIP.cracked, RIP.open, share)); star.grow(mix(SWELL.cracked, 1, snap(clamp01(share / SWELL.grown)))); });
      star.shed();
      teller.tell("ripped", star.feet, 1, id);
      free.give();
      await step(act, star, greet);
      await ball.done;
    } else { star.settle(); teller.tell("ripped", star.feet, 1, id); free.give(); }

    if (finish && star.marks) {
      star.actor.facing = 0;
      star.actor.card.rotation.x = 0;
      if (stage.calm) await tellOnly(act, teller, star);
      else { await score(act, hands, star, finish, star.marks); star.letGo(); }
    }
    teller.tell("celebrate", star.feet, 1, id);
    joy.give();
    if (!stage.calm) await act.run((after.move.steps - 1) * STEP_SECONDS, (share) => star.play(after.move, share * (after.move.steps - 1)));
  });
  return { shown: free.heard, done: joy.heard, finish: () => play.finish(), cancel: () => play.cancel() };
}

/** From the scissors onto the chest of the black figure, feet on its feet and as tall as it is. */
async function fly(act: Act, { stage, world }: Ending["hands"], thrown: Actor, tall: Stranger["tall"], meanwhile: (share: number) => void): Promise<void> {
  const { object, card } = thrown;
  const [half, size, fits] = [tall / 2, object.scale.x, tall / thrown.person.tall];
  const [from, to] = [object.position.clone(), new Vector3(0, world.floorAt(0, MYSTERY_Z), MYSTERY_Z + ON_TOP)];
  const route: Route = { from, fromTurn: object.quaternion.clone(), to, half, sail: { ...SAILS.target, bow: skyFor(stage.rig, from, to, half, SAILS.target.bow) }, lean: 0, roll: 0.4 };
  await act.run(LENGTH.fly, (share) => {
    sailTo(object, route, share);
    object.scale.setScalar(mix(size, fits, clamp01(share * 1.6)));
    if (share < 1) { meanwhile(share); return; }
    object.rotation.set(0, 0, 0);
    card.rotation.set(-TUNING.lean, 0, 0);
    thrown.stand();
    thrown.bend(-0.24, 0.05);
  }, { stepped: false });
}

/** They stand there for a moment, and one drawing leads over to what comes next. */
async function step(act: Act, star: Star, greet: number): Promise<void> {
  const { finish } = star.telling;
  if (!finish) return;
  await act.wait(Math.max(greet - STEP_SECONDS, 0));
  star.actor.mark();
  star.actor.facing *= 0.5;
  star.actor.card.rotation.x *= 0.5;
  star.actor.toward(finish.move, 0, 0.5);
  star.actor.stand();
  await act.hold(1);
}

/** Without movement the show still says what happens, so nobody waits for anything. */
async function tellOnly(act: Act, teller: Ending["hands"]["teller"], star: Star): Promise<void> {
  for (const moment of ["crouch", "takeoff", "hang", "slam", "land"] as const) { teller.tell(moment, star.feet, 0.6, star.answer.id); await act.wait(0.1); }
}
