import type { StageClock } from "../contract";
import { mix } from "../engine/ease";

/** Fast-forward. Everything still happens, in order, only quickly, so there is no second code path that could end up somewhere else. */
export const RUSH = 11;

/** The director's hand on the clock. All lengths are seconds as the player feels them, not stage time. */
export interface Tempo {
  /** Hold the picture. The camera still trembles, nothing else moves. */
  freeze(seconds: number): void;
  /** Slow motion for a while, then ease back over `back` to `after`: normal speed, or a little more to catch up. `after` holds until `clear`. */
  slow(rate: number, seconds: number, back?: number, after?: number): void;
  /** Back to normal speed now. */
  clear(): void;
  /** Fast-forward for as long as `needed` says so. Holds and slow motion asked for meanwhile are left out. */
  rush(needed: () => boolean): void;
  readonly rushing: boolean;
  /** Seconds the player has been watching. Slow motion and held frames count in full. */
  readonly watched: number;
  update(): void;
}

export function createTempo(clock: StageClock, calm: () => boolean): Tempo {
  let [frozen, slowRate, slowLeft, back, backLeft, cruise] = [0, 1, 0, 1, 0, 1];
  let hurried: (() => boolean) | null = null;
  let watched = 0;

  const apply = (): void => {
    if (hurried) clock.rate = RUSH;
    else if (frozen > 0) clock.rate = 0;
    else clock.rate = slowLeft > 0 ? slowRate : backLeft > 0 ? mix(cruise, slowRate, (backLeft / back) ** 1.6) : cruise;
  };
  const clear = (): void => { [frozen, slowLeft, backLeft, cruise] = [0, 0, 0, 1]; apply(); };

  return {
    clear,
    get rushing() { return hurried !== null; },
    get watched() { return watched; },
    freeze(seconds) {
      if (calm() || hurried) return;
      frozen = Math.max(frozen, seconds);
      apply();
    },
    slow(rate, seconds, ease = 0.18, after = 1) {
      if (calm() || hurried) return;
      cruise = after;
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
      watched += left;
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
