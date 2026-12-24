import { Vector3 } from "three";
import type { AnswerView, Shot, StageEvent } from "../contract";
import type { Show } from "./show";
import { TIMING } from "./timing";

export type Finale = Extract<StageEvent, { type: "finale" }>;

/** Where the photo is taken: the picture for the window as it is now, and the middle of the row. */
export interface Studio { shot(): Shot; at: Vector3 }

/** The last page: everybody of the chain comes in, stands still, and the camera clicks. */
export async function takePhoto(show: Show, { chain, total, band }: Finale, studio: Studio): Promise<void> {
  const { world, cast, operator, log } = show;
  log.mark("closing");
  const motion = world.finale(chain, total, band);
  operator.glide(studio.shot, 1.4, { delay: 0.3 });
  await show.wait(1);
  const line = cast.lineUp(chain, studio.at);
  await Promise.all([show.within(motion.done, TIMING.finale + 0.5), show.within(line.done, 2.5)]);
  await portrait(show, chain, studio.at);
  log.mark("finished");
}

/** Everybody stands still for the team photo, and then the paper flies: a wave from left to right, one burst for every player who was solved. */
async function portrait(show: Show, chain: readonly AnswerView[], at: Vector3): Promise<void> {
  const { stage, world } = show;
  show.cue("camera.click");
  stage.rig.kick(0.25);
  world.crowd("jump", 1);
  show.cue("crowd.roar", { power: 1 });
  show.cue("confetti");
  const { spot1, spot2, cream } = stage.palette;
  chain.forEach((player, i) => {
    if (player.how !== "solved") return;
    const side = chain.length > 1 ? (i / (chain.length - 1)) * 2 - 1 : 0;
    void show.wait(i * 0.1).then(() => stage.paper.burst("confetti", new Vector3(at.x + side * 5, 0.3, at.z + 0.6), { count: 24, power: 1.1, up: 1, spread: 0.5, tints: [spot1, spot2, cream] }));
  });
  await show.wait(0.5);
}
