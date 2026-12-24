import { RIM } from "../measures";

/** Ropes hang from twelve hooks. Every row of knots sits half a hook further round than the one above, so the ropes cross in diamonds. */
export const HOOKS = 12;
export const ROWS = 8;
export const KNOTS = HOOKS * ROWS;

/** Distance from the middle and depth under the rim for every row, off the approved picture: long narrow V shapes, diamonds, a waist, a flare. */
const RADIUS = [0.402, 0.306, 0.256, 0.23, 0.218, 0.215, 0.222, 0.234] as const;
const DROP = [0.028, 0.285, 0.368, 0.45, 0.531, 0.611, 0.69, 0.778] as const;

export interface NetPlan { long: number; wide: number }

export const angleOf = (row: number, hook: number): number => ((15 + 30 * hook + (row % 2) * 15) * Math.PI) / 180;

/** The knots of a net at rest, x y z each, measured from the middle of the rim. Row by row, the front in the middle of each row. */
export function restingKnots(plan: NetPlan, into: Float32Array): void {
  for (let row = 0; row < ROWS; row++) for (let hook = 0; hook < HOOKS; hook++) {
    const at = (row * HOOKS + hook) * 3;
    const turn = angleOf(row, hook);
    const loose = 1 + Math.sin(hook * 2.4 + row * 1.7) * 0.016 * Math.min(1, row / 3);
    const radius = (RADIUS[row] as number) * (row === 0 ? 1 : plan.wide) * loose;
    into[at] = Math.sin(turn) * radius;
    into[at + 1] = -(DROP[row] as number) * (row === 0 ? 1 : plan.long) - (row === ROWS - 1 ? Math.sin(hook * 3.9) * 0.012 : 0);
    into[at + 2] = Math.cos(turn) * radius;
  }
}

/** The knot that rope `hook` runs through in this row. Half of the ropes wind to the right, half to the left. */
export const knotOf = (hook: number, row: number, right: boolean): number => {
  const step = right ? hook + (row >> 1) : hook - ((row + 1) >> 1);
  return row * HOOKS + ((step % HOOKS) + HOOKS) % HOOKS;
};

/** The ring as a line of points, first at the left, over the front to the right, and home over the back. */
export function ringPoint(share: number, into: { x: number; z: number }): void {
  const turn = -Math.PI / 2 + share * Math.PI * 2;
  into.x = Math.sin(turn) * RIM.radius;
  into.z = Math.cos(turn) * RIM.radius;
}
