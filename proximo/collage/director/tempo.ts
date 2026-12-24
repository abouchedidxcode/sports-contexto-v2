import type { StageClock } from "../contract";
import { mix } from "../engine/ease";

/** Fast-forward. Everything still happens, in order, only quickly, so there is no second code path that could end up somewhere else. */
export const RUSH = 11;

/** The director's hand on the clock. All lengths are seconds as the player feels them, not stage time. */
export interface Tempo {
  /** Hold the picture. The camera still trembles, nothing else moves. */
  freeze(seconds: number): void;
  /** Slow motion for a while, then ease back to normal over `back`. */
  slow(rate: number, seconds: number, back?: number): void;
  /** Back to normal speed now. */
  clear(): void;
  /** Fast-forward for as long as this says so. */
  rush(until: () => boolean): void;
  readonly rushing: boolean;
  update(): void;
}

export function createTempo(clock: StageClock, calm: () => boolean): Tempo {
  let [frozen, slowRate, slowLeft, back, backLeft] = [0, 1, 0, 0, 0];
  let finished: (() => boolean) | null = null;

  const apply = (): void => {
    if (finished) { clock.rate = RUSH; return; }
    if (frozen > 0) { clock.rate = 0; return; }
    clock.rate = slowLeft > 0 ? slowRate : backLeft > 0 ? mix(1, slowRate, (backLeft / back) ** 1.6) : 1;
  };

  return {
    get rushing() { return finished !== null; },
    freeze(seconds) { if (!calm()) { frozen = Math.max(frozen, seconds); apply(); } },
    slow(rate, seconds, ease = 0.18) {
      if (calm()) return;
      slowRate = slowLeft > 0 ? Math.min(slowRate, rate) : rate;
      slowLeft = Math.max(slowLeft, seconds);
      back = Math.max(ease, 0.001);
      backLeft = back;
      apply();
    },
    clear() { [frozen, slowLeft, backLeft] = [0, 0, 0]; apply(); },
    rush(until) { finished = until; [frozen, slowLeft, backLeft] = [0, 0, 0]; apply(); },
    update() {
      if (finished?.()) finished = null;
      let left = clock.real;
      const used = Math.min(frozen, left);
      frozen -= used;
      left -= used;
      const slowed = Math.min(slowLeft, left);
      slowLeft -= slowed;
      left -= slowed;
      if (frozen <= 0 && slowLeft <= 0) backLeft = Math.max(0, backLeft - left);
      apply();
    },
  };
}
