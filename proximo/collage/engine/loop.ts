import { STEP_SECONDS } from "./clock";
import type { Meter } from "./meter";
import { damp } from "./spring";

export interface LoopWork {
  /** Captures move the clock by hand. */
  manual: boolean;
  meter: Meter;
  /** Something is moving at full rate. */
  busy(): boolean;
  /** How much of the camera's own life to show, 0 to 1. */
  life(share: number): void;
  frame(seconds: number, finished: () => void): void;
  draw(): void;
  /** A full-rate frame was drawn this many milliseconds after the last. */
  late(gapMs: number): void;
  /** Keeps loading going while the clock stands still. Returns true when the picture may have changed. */
  pump(): boolean;
}

export interface Loop {
  start(): void;
  /** Draw every frame for at least this long. */
  wake(seconds: number): void;
  /** The next finished picture. */
  drawn(): Promise<void>;
  /** Moves the clock on by hand, in sixtieths of a second. Settles once the last picture is drawn. */
  advance(ms: number): Promise<void>;
  readonly resting: boolean;
  dispose(): void;
}

const QUIET_AFTER = 5;
const HIDDEN_GAP = 0.25;
const FRAME = 1 / 60;
/** Phones with fast screens draw at most this often. Nobody sees more in paper that moves twelve times a second, but the battery does. */
const SHORTEST_TOUCH_GAP_MS = 10.5;

const otherWork = (): Promise<void> => new Promise((resolve) => { const line = new MessageChannel(); line.port1.onmessage = () => { line.port1.close(); resolve(); }; line.port2.postMessage(null); });

/**
 * Full rate while something moves. After a few quiet seconds the camera comes to rest and only the twelve held poses a second are drawn:
 * the picture is the same, the phone stays cool. Any event, touch or key brings it straight back.
 */
export function createLoop(work: LoopWork): Loop {
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  let [handle, last, lastDrawn, saved, awake, life] = [0, 0, 0, 0, QUIET_AFTER, 1];
  let [running, resting, gone, inFrame] = [false, false, false, false];
  const viewers: (() => void)[] = [];

  const finish = (started: number, gap: number, wasResting: boolean): void => {
    inFrame = false;
    if (gone) return;
    work.draw();
    const now = performance.now();
    if (gap > 0) { work.meter.frame(gap, now - started, wasResting); if (!wasResting) work.late(gap); }
    lastDrawn = started;
    for (const viewer of viewers.splice(0)) viewer();
  };

  const step = (seconds: number, gap: number, started: number): void => {
    inFrame = true;
    const wasResting = resting;
    const busy = work.busy();
    awake = busy ? Math.max(awake, 1.2) : awake - seconds;
    life = damp(life, awake > 0 ? 1 : 0, awake > 0 ? 3 : 1.6, seconds);
    if (life < 0.02 && awake <= 0) life = 0;
    work.life(life);
    resting = life === 0 && awake <= 0;
    work.frame(seconds, () => finish(started, gap, wasResting || resting));
  };

  const onFrame = (time: number): void => {
    if (gone) return;
    handle = requestAnimationFrame(onFrame);
    if (inFrame) return;
    if (work.manual) { if (work.pump()) work.draw(); return; }
    const gap = last === 0 ? FRAME : (time - last) / 1000;
    if (touch && gap * 1000 < SHORTEST_TOUCH_GAP_MS) return;
    last = time;
    const seconds = gap > HIDDEN_GAP ? FRAME : gap;
    saved += seconds;
    if (resting && awake <= 0 && !work.busy() && saved < STEP_SECONDS - 0.004) return;
    const spent = saved;
    saved = 0;
    const started = performance.now();
    step(spent, lastDrawn === 0 || gap > HIDDEN_GAP ? 0 : started - lastDrawn, started);
  };

  const onShow = (): void => { last = 0; lastDrawn = 0; if (document.visibilityState === "visible") loop.wake(1); };

  const loop: Loop = {
    get resting() { return resting; },
    start() {
      if (running || gone) return;
      running = true;
      document.addEventListener("visibilitychange", onShow);
      handle = requestAnimationFrame(onFrame);
    },
    wake(seconds) { awake = Math.max(awake, Math.max(seconds, 0) + (seconds > 0 ? QUIET_AFTER : 0)); },
    drawn: () => new Promise((resolve) => { if (gone) resolve(); else viewers.push(resolve); }),
    async advance(ms) {
      let left = ms / 1000;
      while (left > 1e-6 && !gone) {
        const seconds = Math.min(left, FRAME);
        left -= seconds;
        while (inFrame) await otherWork();
        const picture = loop.drawn();
        step(seconds, 0, performance.now());
        await picture;
        await otherWork();
      }
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(handle);
      document.removeEventListener("visibilitychange", onShow);
      for (const viewer of viewers.splice(0)) viewer();
    },
  };
  return loop;
}
