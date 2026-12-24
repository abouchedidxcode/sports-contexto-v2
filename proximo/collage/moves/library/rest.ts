import { plant } from "../goals";
import type { Call, Page, Recipe } from "../recipe";
import type { Key } from "../track";

/**
 * How people stand when nothing happens. Weight on one leg, that hip out and up, shoulders turned and tipped the other way, something to do for
 * the hands. Each attitude is one drawing that is kept for a whole round, with small things that happen every two seconds: every `BIT` steps the
 * body is back in exactly the first drawing, so any one of them can be played alone.
 */
export const BIT = 24;
const BITS = 4;

/** Weight on the right leg (left in the picture), the left one is free and a little in front. `by` is how far the hip goes out. */
export const onRight = (by = 0.12, out = 0.42): Key => ({
  hips: [-by, 0.955, 0], pelvis: [-12, -1, 7], chest: [16, -2, -6], head: [4, -1, 2], footR: plant(0.11, -0.05, 18), footL: plant(out, 0.13, 40),
});
export const onLeft = (by = 0.12, out = 0.42): Key => ({
  hips: [by, 0.955, 0], pelvis: [12, -1, -7], chest: [-16, -2, 6], head: [-4, -1, -2], footL: plant(0.11, -0.05, 18), footR: plant(out, 0.13, 40),
});

/** One deep breath: the chest comes up, stays, goes down. */
export function breath(page: Page, at: number, deep = 1): void {
  page.hold(0, at);
  page.nudge(at + 3, { hips: [0, 0.004, 0], chest: [0, -2.6 * deep, 0], shrug: [4 * deep, 4 * deep] }, "both");
  page.hold(at + 3, at + 8, "hips", "chest", "shrug");
  page.back(at + 12, 0);
}
/** Looks to one side, shoulders a little later. */
export function glance(page: Page, at: number, side: 1 | -1): void {
  page.hold(0, at);
  page.nudge(at + 2, { head: [16 * side, -2, 4 * side] }, "out");
  page.nudge(at + 4, { chest: [6 * side, 0, 0] }, "out");
  page.hold(at + 2, at + 13, "head");
  page.hold(at + 4, at + 14, "chest");
  page.back(at + 16, 0, "both", "head");
  page.back(at + 18, 0, "both", "chest");
}
/** The weight sinks into the hip and comes back. */
export function sink(page: Page, at: number, side: 1 | -1): void {
  page.hold(0, at);
  page.nudge(at + 4, { hips: [0.035 * side, -0.014, 0], pelvis: [0, 0, -2.5 * side], chest: [0, 1.5, 2.5 * side], head: [0, 1, -2 * side] }, "both");
  page.hold(at + 4, at + 14, "hips", "pelvis", "chest", "head");
  page.back(at + 19, 0);
}

/** Nobody stands exactly like the next one. */
export function own(page: Page, call: Call): void {
  const by = (salt: number, size: number): number => (call.dice(salt) - 0.5) * 2 * size;
  page.nudge(0, { hips: [by(11, 0.014), 0, 0], pelvis: [by(12, 4), 0, by(13, 1)], chest: [by(14, 5), by(15, 2), by(16, 1.5)], head: [by(17, 3), by(18, 2), by(19, 3)] });
}

/** Something that starts at this step and is over within `BIT` steps. */
export type Bit = (at: number) => void;
/** Two seconds each, in an order of their own. `side` is the leg that carries: 1 the left one, -1 the right one. `more` is what only this attitude does. */
export function live(page: Page, call: Call, side: 1 | -1, more?: Bit): void {
  perform(page, call, [(at) => breath(page, at + 3), (at) => glance(page, at + 2, -side as 1 | -1), more ?? ((at) => sink(page, at + 2, side)), (at) => breath(page, at + 6, 0.8)]);
}
export function perform(page: Page, call: Call, bits: readonly Bit[]): void {
  own(page, call);
  const first = Math.floor(call.dice(1) * bits.length);
  for (let i = 0; i < bits.length; i++) { bits[(i + first) % bits.length]?.(i * BIT); page.back((i + 1) * BIT, 0); }
}

/** `either` attitudes may stand the other way round, whatever hand their owner shoots with. */
export const rest = (name: Recipe["name"], write: Recipe["write"], either = false): Recipe => ({ name, steps: BITS * BIT, loop: true, either, write });
/** Something that goes on all the time and closes after `BIT` steps. */
export const beat = (name: Recipe["name"], write: Recipe["write"]): Recipe => ({ name, steps: BIT, loop: true, write });
