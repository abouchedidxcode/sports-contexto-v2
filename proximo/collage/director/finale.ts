import { Vector3 } from "three";
import type { AnswerView, Motion, Shot, StageEvent } from "../contract";
import type { Show } from "./show";
import { TIMING } from "./timing";

export type Finale = Extract<StageEvent, { type: "finale" }>;

/** Where the photo is taken: the picture of the empty court for the window as it is now, and the middle of the group. */
export interface Studio {
  shot(): Shot;
  at: Vector3;
  /** The magazine lies closed on the desk. It opens straight onto the photo, with everybody already in it. */
  closed: boolean;
}

/** What cast and world offer for the photo beyond the contract. A lab with bare cards has neither, and the show goes on. */
interface Posing { lineUp(chain: readonly AnswerView[], at: Vector3, entrance?: "one by one" | "with the page"): Motion; readonly teamShot?: Shot | null }
interface Camera { click?(): Motion }

/** Seconds everybody is looked at before the click, and seconds the picture stands still after it. */
const BREATH = 0.5;
const HOLD = 0.33;

/** The last page: everybody of the chain comes in, stands still, and the camera clicks. */
export async function takePhoto(show: Show, { chain, total, band }: Finale, studio: Studio): Promise<void> {
  const { world, operator, log } = show;
  const cast = show.cast as unknown as Posing;
  const picture = (): Shot => cast.teamShot ?? studio.shot();
  log.mark("closing");
  const motion = world.finale(chain, total, band);
  const line = cast.lineUp(chain, studio.at, studio.closed ? "with the page" : "one by one");
  operator.glide(picture, studio.closed ? 1.7 : 1.05, { delay: 0.05 });
  await Promise.all([show.within(motion.done, TIMING.finale + 0.5), show.within(line.done, 6)]);
  await portrait(show, chain, studio.at);
  log.mark("finished");
}

/** Everybody stands still for the team photo, and then the paper flies: a wave from left to right, one burst for every player who was solved. */
async function portrait(show: Show, chain: readonly AnswerView[], at: Vector3): Promise<void> {
  const { stage, world, tempo } = show;
  await show.wait(BREATH);
  show.cue("camera.click", { power: 1 });
  (world as Camera).click?.();
  tempo.freeze(HOLD);
  if (stage.calm) return;
  stage.rig.kick(0.22);
  await show.wait(0.06);
  world.crowd("jump", 1);
  show.cue("crowd.roar", { power: 1 });
  const solved = chain.filter((player) => player.how === "solved");
  if (solved.length) show.cue("confetti");
  const { spot1, spot2, cream } = stage.palette;
  chain.forEach((player, i) => {
    if (player.how !== "solved") return;
    const side = chain.length > 1 ? (i / (chain.length - 1)) * 2 - 1 : 0;
    void show.wait(i * 0.07).then(() => stage.paper.burst("confetti", new Vector3(at.x + side * 2.2, 2.6, at.z - 0.9), { count: 16, power: 0.9, up: 1.1, spread: 0.7, tints: [spot1, spot2, cream] }));
  });
  await show.wait(0.5);
}
