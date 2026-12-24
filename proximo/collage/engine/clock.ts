import type { StageClock } from "../contract";

export const STEP_SECONDS = 1 / 12;
/** A stall moves the stage by at most this much, so nothing teleports after a hitch. */
export const LONGEST_FRAME = 0.1;
/** Frames never land exactly on a twelfth of a second. Taking the step a hair early keeps the rhythm even at 60 and 120 Hz. */
const STEP_SLACK = 0.004;
const FASTEST = 16;

/**
 * The one clock of the stage. `now` runs with `rate`. `step` is the same time, held for a twelfth of a second of screen time, so slow
 * motion has more in-between poses instead of freezing for half a second, exactly as a stop-motion animator would shoot it.
 */
export class DrivenClock implements StageClock {
  now = 0;
  delta = 0;
  real = 0;
  step = 0;
  stepped = false;
  pose = 0;
  rate = 1;
  #sinceStep = 0;

  /** Move on by this many real seconds. */
  tick(seconds: number): void {
    this.real = Math.min(Math.max(Number.isFinite(seconds) ? seconds : 0, 0), LONGEST_FRAME);
    this.delta = this.real * Math.min(Math.max(this.rate, 0), FASTEST);
    this.now += this.delta;
    this.stepped = false;
    /* Above normal speed the poses follow stage time, so fast-forward shows every pose. */
    this.#sinceStep += Math.max(this.real, this.delta);
    if (this.#sinceStep < STEP_SECONDS - STEP_SLACK || this.now <= this.step) return;
    this.#sinceStep = this.#sinceStep >= STEP_SECONDS * 2 ? 0 : this.#sinceStep - STEP_SECONDS;
    this.#hold();
  }

  strike(): void {
    this.#sinceStep = 0;
    if (this.now > this.step || !this.stepped) this.#hold();
  }

  #hold(): void {
    this.step = this.now;
    this.stepped = true;
    this.pose += 1;
  }
}
