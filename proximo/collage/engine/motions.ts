import type { Ease, Motion, MotionOptions, Motions, StageClock } from "../contract";
import { linear } from "./ease";
import { report } from "./report";

/** Motions in this group run for ever in the background and do not count as the stage being busy. */
export const AMBIENT = "ambient";

const settled = Promise.resolve();
export const still = (): Motion => ({ done: settled, finish: () => undefined, cancel: () => undefined });

/** One running motion. Kept as a class so a frame only changes numbers and never allocates. */
class Running implements Motion {
  over = false;
  readonly done: Promise<void>;
  #settle: () => void = () => undefined;

  constructor(
    readonly begins: number,
    readonly seconds: number,
    readonly group: string,
    readonly stepped: boolean,
    readonly ease: Ease,
    readonly update: ((share: number) => void) | null,
  ) {
    this.done = new Promise((resolve) => { this.#settle = resolve; });
  }

  /** Returns true when it has nothing left to do. */
  tick(clock: StageClock): boolean {
    if (this.over) return true;
    if (clock.now >= this.begins + this.seconds) { this.finish(); return true; }
    if (clock.now < this.begins || (this.stepped && !clock.stepped)) return false;
    this.show((clock.now - this.begins) / this.seconds);
    return this.over;
  }

  show(share: number): void {
    if (!this.update) return;
    try { this.update(this.ease(share)); } catch (error) { report(error, `motion ${this.group || "without a group"}`); this.#end(); }
  }

  finish(): void {
    if (this.over) return;
    this.over = true;
    this.show(1);
    this.#settle();
  }

  cancel(): void { this.#end(); }

  #end(): void {
    if (this.over) return;
    this.over = true;
    this.#settle();
  }
}

export interface DrivenMotions extends Motions {
  /** Moves everything on by the clock's last tick. */
  update(): void;
  /** How many motions are running, for the probe. */
  readonly count: number;
  dispose(): void;
}

/**
 * Runs every timed movement on the stage clock. The last frame of a motion always applies its final value on the exact frame its time
 * is up, stepped or not, so contacts are never up to a twelfth of a second late. Promises settle before that frame is drawn.
 */
export function createMotions(clock: StageClock): DrivenMotions {
  const running: Running[] = [];

  const start = (seconds: number, update: ((share: number) => void) | null, options: MotionOptions): Motion => {
    const delay = Math.max(options.delay ?? 0, 0);
    const motion = new Running(clock.now + delay, Math.max(Number.isFinite(seconds) ? seconds : 1e9, 0), options.group ?? "", options.stepped ?? false, options.ease ?? linear, update);
    if (motion.seconds === 0 && delay === 0) { motion.finish(); return motion; }
    if (delay === 0) motion.show(0);
    if (!motion.over) running.push(motion);
    return motion;
  };

  const each = (group: string, act: (motion: Running) => void): void => {
    /* New motions may start while these end, so only those already here are touched. */
    for (let i = 0, count = running.length; i < count; i++) { const motion = running[i]; if (motion && !motion.over && motion.group === group) act(motion); }
  };

  return {
    run: (seconds, update, options = {}) => start(seconds, update, options),
    wait: (seconds, group) => start(seconds, null, group === undefined ? {} : { group }),
    finishGroup: (group) => each(group, (motion) => motion.finish()),
    cancelGroup: (group) => each(group, (motion) => motion.cancel()),
    get busy() { for (const motion of running) if (!motion.over && motion.group !== AMBIENT) return true; return false; },
    get count() { return running.length; },
    update() {
      const count = running.length;
      for (let i = 0; i < count; i++) (running[i] as Running).tick(clock);
      let kept = 0;
      for (let i = 0; i < running.length; i++) { const motion = running[i] as Running; if (!motion.over) running[kept++] = motion; }
      running.length = kept;
    },
    dispose() { for (const motion of running) motion.cancel(); running.length = 0; },
  };
}
