import type { Vec3 } from "../../contract";
import { dot, reach, scale, smooth, unit } from "../solid/vector";

/** One lamp for everybody, high on the left and a little in front. */
export const LAMP: Vec3 = unit([-0.5, 0.66, 0.56]);
/** How squarely it has to meet the chest at least. Below this the head's shadow would turn a whole shirt black, letters and all. */
const FACING = 0.36;

/**
 * Where the lamp hangs for one pose. Somebody who bends or turns away from it takes it along, just as far as the chest needs, the way a draughtsman
 * would move his light. Everybody else keeps the common one. `front` is the way the chest looks.
 */
export function lampFor(front: Vec3): Vec3 {
  const seen = front[2] < 0 ? scale(front, -1) : front;
  const facing = dot(LAMP, seen);
  if (facing >= FACING) return LAMP;
  const further = FACING * Math.sqrt((1 - facing * facing) / (1 - FACING * FACING)) - facing;
  /* Seen from the side there are no letters to save, and front and back must not pull the lamp two ways. */
  return unit(reach(LAMP, seen, further * smooth(0, 0.3, seen[2])));
}
