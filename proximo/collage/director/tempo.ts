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
  /** Fast-forward for as long as `needed` says so. Holds and slow motion asked for meanwhile are left out. */
  rush(needed: () => boolean): void;
  readonly rushing: boolean;
  update(): void;
}

export function createTempo(clock: StageClock, calm: () => boolean): Tempo {
  let [frozen, slowRate, slowLeft, back, backLeft] = [0, 1, 0, 1, 0];
  let hurried: (() => boolean) | null = null;

  const apply = (): void => {
    if (hurried) clock.rate = RUSH;
    else if (frozen > 0) clock.rate = 0;
    else clock.rate = slowLeft > 0 ? slowRate : backLeft > 0 ? mix(1, slowRate, (backLeft / back) ** 1.6) : 1;
  };
  const clear = (): void => { [frozen, slowLeft, backLeft] = [0, 0, 0]; apply(); };

  return {
    clear,
    get rushing() { return hurried !== null; },
    freeze(seconds) {
      if (calm() || hurried) return;
      frozen = Math.max(frozen, seconds);
      apply();
    },
    slow(rate, seconds, ease = 0.18) {
      if (calm() || hurried) return;
      slowRate = slowLeft > 0 ? Math.min(slowRate, rate) : rate;
      slowLeft = Math.max(slowLeft, seconds);
      back = Math.max(ease, 0.001);
      backLeft = back;
      apply();
    },
    rush(needed) { hurried = needed; clear(); },
    update() {
      if (hurried && !hurried()) hurried = null;
      let left = clock.real;
      const held = Math.min(frozen, left);
      frozen -= held;
      left -= held;
      const slowed = Math.min(slowLeft, left);
      slowLeft -= slowed;
      left -= slowed;
      if (frozen <= 0 && slowLeft <= 0) backLeft = Math.max(0, backLeft - left);
      apply();
    },
  };
}
