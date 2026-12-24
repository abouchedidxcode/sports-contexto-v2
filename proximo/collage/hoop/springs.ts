/** A spring that swings past its goal and calms down, unlike the one in the engine, which never overshoots. */
export interface Swing { at: number; speed: number; readonly pace: number; readonly calm: number }

/** `pace` in radians a second, `calm` 0 swings for ever, 1 does not swing at all. */
export const swingOf = (pace: number, calm: number): Swing => ({ at: 0, speed: 0, pace, calm });

export function swing(state: Swing, goal: number, seconds: number): number {
  state.speed += (-(state.pace * state.pace) * (state.at - goal) - 2 * state.calm * state.pace * state.speed) * seconds;
  state.at += state.speed * seconds;
  return state.at;
}

/** Whether anybody could see it move. */
export const lively = (state: Swing, goal: number): boolean => Math.abs(state.speed) > 0.012 || Math.abs(state.at - goal) > 0.0012;

export const settle = (state: Swing, goal: number): void => { state.at = goal; state.speed = 0; };
