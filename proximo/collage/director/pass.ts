import type { AnswerView } from "../contract";
import { followHero, HERO_SPOT } from "./hero";
import { angleFor, foundShot, openness, portraitShot } from "./shots";
import type { Show } from "./show";
import type { Take } from "./take";
import { TIMING } from "./timing";

/** No impact, no cheering. Somebody peels the black paper off by hand, and there is a player in black and white. The camera only leans in. */
export async function pass(show: Show, answer: AnswerView, take: Take): Promise<void> {
  const { stage, cast, world, operator, log } = show;
  const { rig } = stage;
  const wide = openness(rig.frame);
  const { lens } = angleFor(rig.frame);
  const hero = followHero(show);
  const pitch = 18 - wide * 4;

  log.mark("uncovering");
  world.crowd("quiet");
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, 2.6, { pitch, yaw: 3, lens }, 0.14), 3);
  const beats = cast.reveal(answer);
  await show.within(beats.shown, TIMING.pass.peel + 1);
  take.show();
  log.mark("named");
  operator.aim(() => foundShot(rig.frame, hero.staying("whole"), hero.tall), 3);
  await Promise.all([show.within(beats.done, 1.2), show.wait(TIMING.pass.rest)]);
  world.crowd("murmur", 0.3);
  log.mark("settled");
}
