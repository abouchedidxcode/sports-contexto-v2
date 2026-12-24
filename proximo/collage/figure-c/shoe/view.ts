import type { Vec3 } from "../../contract";
import { smooth, type Frame, type V3 } from "../solid/vector";

/** How far from above a shoe on the floor is seen, as a sine. The photographer stands, the feet are below the lens. */
const ABOVE = 0.27;

/** ABOVE for a foot flat on the floor, 0 for one in the air. */
export const aboveOf = (foot: Frame, ankle: number): number => ABOVE * smooth(0.7, 0.95, foot.y[1]) * smooth(ankle + 0.22, ankle + 0.06, foot.at[1]);

/** The same turn of the picture as in glsl/shoe.ts, for the scissors. */
export function seenFrom(above: number, ankle: Vec3, at: Vec3): V3 {
  const level = Math.sqrt(1 - above * above);
  const [up, front] = [at[1] - ankle[1], at[2] - ankle[2]];
  return [at[0], ankle[1] + up * level - front * above, at[2]];
}
