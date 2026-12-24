import { BOARD_Z, type Vec3 } from "../../contract";
import { BALL_RADIUS } from "../bones";
import { loose } from "../goals";
import type { V3 } from "../math";
import type { Call, Page } from "../recipe";

/** Bodies and balls in the air. */

export const GRAVITY = 9.81;
export const STEP = 1 / 12;

/** Up quickly, almost still at the top, and down with violence. `height` is where the body is on `hit`. */
export function leap(page: Page, leave: number, top: number, fall: number, hit: number, height: number, peak: number): void {
  page.key(leave, { lift: 0 }, "in");
  for (let step = leave + 1; step <= top; step++) {
    const share = (step - leave) / (top - leave);
    page.key(step, { lift: peak * (1 - (1 - share) ** 2) * (share === 1 ? 0.985 : 1) }, "even");
  }
  page.key((top + fall) / 2, { lift: peak }, "both");
  page.key(fall, { lift: peak * 0.985 }, "both");
  page.key(hit, { lift: height }, "in");
}

/** The ball after it was thrown down: through the ring, off the floor and away. */
export function thrownDown(page: Page, rim: Vec3, from: number, last: number, aside = -0.03): void {
  let [x, y, speed, side] = [rim[0], rim[1] - 0.02, -5.8, aside];
  for (let step = from; step <= last; step++) {
    const past = step - from;
    page.key(step, { ball: loose([x, y, rim[2] + 0.1 + past * 0.02], past * 18) }, step === from ? "in" : "even");
    speed -= GRAVITY * STEP;
    y += speed * STEP;
    x += side;
    /* It kicks away to the side when it meets the floor. */
    if (y < 0.23) { y = 0.23 + (0.23 - y) * 0.5; speed = -speed * 0.6; side = Math.sign(aside) * 0.13; }
  }
}

/** One arc of a ball between two places, written on every step after `start` up to `stop`. */
export function fly(page: Page, start: number, from: Vec3 | V3, stop: number, to: Vec3 | V3, spin = -24, turned = 0): void {
  const time = (stop - start) * STEP;
  const up = (to[1] - from[1]) / time + 0.5 * GRAVITY * time;
  for (let step = start + 1; step <= stop; step++) {
    const t = (step - start) * STEP;
    page.key(step, { ball: loose([from[0] + ((to[0] - from[0]) * t) / time, from[1] + up * t - 0.5 * GRAVITY * t * t, from[2] + ((to[2] - from[2]) * t) / time], turned + spin * (step - start)) }, "even");
  }
}
/** A place on the glass, `aside` and `high` from the middle of the rim. */
export const onGlass = (rim: Vec3, aside: number, high: number): Vec3 => [rim[0] + aside, rim[1] + high, rim[2] + BOARD_Z + BALL_RADIUS];
/** Down through the net from the middle of the rim, to the floor and up again. */
export function dropsThrough(page: Page, rim: Vec3, at: number, last: number, turned = 0): void {
  for (let step = at + 1; step <= last; step++) page.key(step, { ball: loose([rim[0], dropped(rim[1] + 0.1, (step - at) * STEP), rim[2]], turned - 12 * (step - at)) }, "even");
}
/** From the hand to the glass, kissed, into the rim. Returns when it drops through. */
export function kissed(page: Page, { rim }: Call, release: number, glass: number, inside: number, last: number, aside: number, high = 0.62): number {
  const spot = onGlass(rim, aside, high);
  fly(page, release, page.ballAt(release), glass, spot, -26);
  fly(page, glass, spot, inside, [rim[0], rim[1] + 0.1, rim[2]], 14, -26 * (glass - release));
  dropsThrough(page, rim, inside, last);
  return inside;
}

/** The ball from the hand through the middle of the rim and down through the net, with backspin. `steps` is how long it flies. Returns the step at which it drops through. */
export function shotAtRim(page: Page, call: Call, release: number, last: number, steps: number, spin = 34): number {
  const from: V3 = page.ballAt(release);
  const time = steps * STEP;
  const [x, y, z] = [call.rim[0], call.rim[1] + 0.1, call.rim[2]];
  const speed: V3 = [(x - from[0]) / time, (y - from[1]) / time + 0.5 * GRAVITY * time, (z - from[2]) / time];
  for (let i = 1; release + i <= last; i++) {
    const t = i * STEP;
    const past = t - time;
    const at: V3 = past <= 0
      ? [from[0] + speed[0] * t, from[1] + speed[1] * t - 0.5 * GRAVITY * t * t, from[2] + speed[2] * t]
      : [x, dropped(y, past), z];
    page.key(release + i, { ball: loose(at, -spin * i) }, "even");
  }
  return release + steps;
}
/** Held up a little by the net, then down to the floor and up again. */
function dropped(from: number, past: number): number {
  const ground = 0.23;
  const height = from - ground;
  const [first, pull] = [1.9, GRAVITY];
  const fall = (-first + Math.sqrt(first * first + 2 * pull * height)) / pull;
  if (past <= fall) return from - first * past - 0.5 * pull * past * past;
  const up = (first + pull * fall) * 0.62;
  const t = past - fall;
  return Math.max(ground, ground + up * t - 0.5 * pull * t * t);
}
