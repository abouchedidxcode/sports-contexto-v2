import type { Motion, MotionOptions, StageContext } from "../contract";
import { STEP_SECONDS } from "../engine/clock";

/** Thrown inside a sequence that was called off, so the rest of it never runs. Caught by `perform`. */
class CalledOff extends Error {}

/** What a sequence can do while it runs. Everything happens at once when the sequence is being hurried. */
export interface Act {
  /** Calls `update` with 0 to 1. Steps of a twelfth of a second unless `stepped` is false. */
  run(seconds: number, update: (share: number) => void, options?: Omit<MotionOptions, "group">): Promise<void>;
  wait(seconds: number): Promise<void>;
  /** Stand still for this many held poses. */
  hold(poses: number): Promise<void>;
  /** Wait for something outside the stage clock, but no longer than this. Tells whether it arrived. */
  until(work: Promise<unknown>, seconds: number): Promise<boolean>;
  readonly hurried: boolean;
  /** Runs once when the sequence is over, however it ended. */
  finally(tidy: () => void): void;
}

export interface Performance extends Motion {
  readonly over: boolean;
}

let count = 0;

/**
 * A sequence written as an ordinary async function on the stage clock. `finish()` plays the rest in no time and applies every final
 * value. `cancel()` stops where it is. `done` always settles, also when the sequence breaks.
 */
export function perform(stage: StageContext, name: string, play: (act: Act) => Promise<void>): Performance {
  const group = `cast:${name}:${++count}`;
  const tidies: (() => void)[] = [];
  let [hurried, stopped, over] = [false, false, false];
  let hurry: () => void = () => undefined;
  const hurrying = new Promise<void>((resolve) => { hurry = resolve; });
  const goOn = (): void => { if (stopped) throw new CalledOff(); };

  const act: Act = {
    get hurried() { return hurried; },
    run(seconds, update, options = {}) {
      goOn();
      if (hurried) { update(1); return Promise.resolve(); }
      return stage.motions.run(seconds, update, { stepped: true, ...options, group }).done.then(goOn);
    },
    wait(seconds) {
      goOn();
      return hurried ? Promise.resolve() : stage.motions.wait(seconds, group).done.then(goOn);
    },
    hold: (poses) => act.wait(poses * STEP_SECONDS),
    async until(work, seconds) {
      goOn();
      let arrived = false;
      const arrival = work.then(() => { arrived = true; }, () => undefined);
      await Promise.race([arrival, hurried ? Promise.resolve() : hurrying, stage.motions.wait(seconds, group).done]);
      goOn();
      return arrived;
    },
    finally: (tidy) => { tidies.push(tidy); },
  };

  const done = (async (): Promise<void> => {
    try { await play(act); } catch (error) { if (!(error instanceof CalledOff)) stage.report(error, `cast sequence ${name}`); }
    over = true;
    for (const tidy of tidies.reverse()) try { tidy(); } catch (error) { stage.report(error, `end of cast sequence ${name}`); }
  })();

  return {
    done,
    get over() { return over; },
    finish() { if (over || hurried) return; hurried = true; hurry(); stage.motions.finishGroup(group); },
    cancel() { if (over || stopped) return; stopped = true; hurry(); stage.motions.cancelGroup(group); },
  };
}

/** A promise that can be settled from outside, for the moments (`shown`) in the middle of a sequence. */
export interface Signal { readonly heard: Promise<void>; give(): void }
export function signal(): Signal {
  let give: () => void = () => undefined;
  const heard = new Promise<void>((resolve) => { give = resolve; });
  return { heard, give: () => give() };
}

/** Several motions as one. */
export function together(motions: readonly Motion[]): Motion {
  return {
    done: Promise.all(motions.map((motion) => motion.done)).then(() => undefined),
    finish: () => { for (const motion of motions) motion.finish(); },
    cancel: () => { for (const motion of motions) motion.cancel(); },
  };
}
