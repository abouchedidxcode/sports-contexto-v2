import { RIP } from "../../contract";
import { TIMING } from "../../director/timing";
import { STEP_SECONDS } from "../../engine/clock";
import { glide } from "../../engine/ease";
import { perform, signal, type Act } from "../act";
import { PATIENCE, type Ending, type Uncovering } from "./ending";
import type { Star } from "./star";

/** Held poses in which the question mark comes off and the black figure takes the attitude of whoever is under it. */
const BEFORE = 3;
/** The rest of the peel is quicker than its start, so they have their own size before the face is free. */
const GROWN = 0.6;

/** No blow and no cheering. The question mark drops off, somebody pulls the black paper up from the shoes, and there is a player in black and white. */
export function pass({ hands, star, stranger, others }: Ending): Uncovering {
  const { stage, teller } = hands;
  const [free, calm] = [signal(), signal()];
  const play = perform(stage, "pass", async (act) => {
    act.finally(() => { stranger.vanish(); star.settle(); free.give(); calm.give(); });
    others("quiet");
    stranger.unpin(star.root, "loose");
    if (stage.calm) return;
    star.draw();
    stranger.imitate(star.stance, star.actor.facing);
    await Promise.all([act.hold(BEFORE), act.until(star.photo, PATIENCE)]);
    star.wrap("peel");
    await act.hold(1);
    stranger.vanish();
    star.appear();
    teller.tell("peel", star.feet, 1, star.answer.id);
    await act.run(TIMING.pass.peel, (share) => { star.rip(share * RIP.open); star.grow(glide(Math.min(share / GROWN, 1))); });
    star.shed();
    free.give();
    await act.hold(3);
    calm.give();
    await shrug(act, star);
  });
  return { shown: free.heard, done: calm.heard, finish: () => play.finish(), cancel: () => play.cancel() };
}

/** "It was me." Whoever has a ball in their hands only nods. */
async function shrug(act: Act, star: Star): Promise<void> {
  const { actor, stance } = star;
  if (actor.shown?.ball) { actor.jolt(0.6, 2); return; }
  const move = actor.learn("shrug");
  const over = async (to: typeof move, share: number): Promise<void> => { actor.toward(to, 0, share); actor.stand(); await act.hold(1); };
  actor.mark();
  await over(move, 0.5);
  await act.run((move.steps - 1) * STEP_SECONDS, (share) => { actor.strike(move, Math.floor(share * (move.steps - 1) + 1e-4)); actor.stand(); });
  actor.mark();
  await over(stance, 0.5);
}
