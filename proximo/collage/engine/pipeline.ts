import type { DrivenClock } from "./clock";
import type { DrivenMotions } from "./motions";
import { report } from "./report";

/** Stage time moves in slices no longer than this, so a stall or a fast-forward never throws a swinging net out of the arena. */
const LONGEST_SLICE = 1 / 24;
/** How many links of a promise chain are followed before the frame goes on. */
const HOPS = 10;

export interface PipelineWork {
  /** Once, before anything moves. */
  begin(): void;
  /** Before the motions: whoever decides what happens. */
  direct(): void;
  /** After the motions and everything that waited for them: world, cast, paper. */
  parts(): void;
  /** Last, with everything in place: the camera. */
  camera(): void;
}

/**
 * One frame, in order: clock, director, motions, everyone who was waiting for a motion, world, cast, paper, everyone who was waiting for
 * them, camera, picture. The waiting is done with microtasks inside the same animation frame. That is what makes
 * `await motion.done; world.stomp()` land in the very picture that shows the contact instead of one frame late.
 */
export function createPipeline(clock: DrivenClock, motions: DrivenMotions, work: PipelineWork): (seconds: number, finished: () => void) => void {
  let slice = 0;
  let slices = 0;
  let hops = 0;
  let next: () => void = () => undefined;
  let after: () => void = () => undefined;

  const attempt = (act: () => void, where: string): void => { try { act(); } catch (error) { report(error, where); } };
  const hop = (): void => {
    if (hops > 0) { hops -= 1; queueMicrotask(hop); return; }
    next();
  };
  const letOthersIn = (then: () => void): void => { hops = HOPS; next = then; queueMicrotask(hop); };

  const begin = (): void => {
    clock.tick(slice);
    attempt(work.direct, "director");
    attempt(motions.update, "motions");
    letOthersIn(middle);
  };
  const middle = (): void => { attempt(work.parts, "parts"); letOthersIn(end); };
  const end = (): void => {
    attempt(work.camera, "camera");
    slices -= 1;
    if (slices > 0) begin(); else after();
  };

  return (seconds, finished) => {
    slices = Math.max(1, Math.min(12, Math.ceil((seconds * Math.max(clock.rate, 0)) / LONGEST_SLICE - 1e-6)));
    slice = seconds / slices;
    after = finished;
    attempt(work.begin, "frame");
    begin();
  };
}
