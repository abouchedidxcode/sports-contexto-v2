/** A critically damped spring solved exactly, so it lands in the same place at 20 and at 144 frames a second and can never explode. */
export interface Spring { at: number; speed: number }

export const springAt = (at = 0): Spring => ({ at, speed: 0 });

/** Moves `state` toward `target`. `stiffness` is in radians per second: 8 is soft, 30 is a knock. */
export function spring(state: Spring, target: number, stiffness: number, seconds: number): number {
  const away = state.at - target;
  const pull = state.speed + stiffness * away;
  const fade = Math.exp(-stiffness * seconds);
  state.at = target + (away + pull * seconds) * fade;
  state.speed = (state.speed - pull * stiffness * seconds) * fade;
  return state.at;
}

/** Closes the gap at the same speed whatever the frame rate. */
export const damp = (current: number, target: number, rate: number, seconds: number): number => target + (current - target) * Math.exp(-rate * seconds);

/** Slow wandering between -1 and 1 that never repeats in a way you would notice. */
export const wander = (time: number, seed: number): number =>
  Math.sin(time + seed * 12.9) * 0.55 + Math.sin(time * 1.73 + seed * 78.2) * 0.3 + Math.sin(time * 2.61 + seed * 37.7) * 0.15;
