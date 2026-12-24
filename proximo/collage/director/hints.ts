import type { Cue, HintResult } from "../contract";
import { HERO_SPOT } from "./hero";
import { angleFor, mixShot, portraitShot } from "./shots";
import type { Show } from "./show";
import type { Take } from "./take";
import { TIMING } from "./timing";

/** Each kind of clipping is fixed to the wall in its own way. */
const FIXED_WITH: readonly Cue[] = ["staple", "tape.stick", "sticker", "staple"];

/**
 * A clipping is slapped onto the wall, the words appear, and what it says is put on the mystery player. The camera leans toward that, so nobody
 * misses that the black figure has just put on a pair of shorts.
 */
export async function pinHint(show: Show, hint: HintResult, take: Take, quiet: () => boolean): Promise<void> {
  const { stage, cast, operator, log } = show;
  show.cue("hint.drop");
  if (!stage.calm) await show.wait(TIMING.hint.pin);
  take.show();
  log.mark("pinned");
  show.cue(FIXED_WITH[(hint.level - 1) % FIXED_WITH.length] ?? "staple");
  const dressed = cast.dress?.(hint);
  const lean = dressed !== undefined && quiet() && !stage.calm;
  if (lean) {
    const { rig } = stage;
    const { lens, pitch } = angleFor(rig.frame);
    operator.aim(() => mixShot(show.playing(), portraitShot(rig.frame, HERO_SPOT, 3.4, { pitch: pitch - 6, yaw: 0, lens }, 0.1), 0.42), 5);
  }
  await Promise.all([dressed ? show.within(dressed.done, 1.4) : show.wait(0), show.wait(TIMING.hint.settle)]);
  if (lean && quiet()) show.home(3.6);
}
