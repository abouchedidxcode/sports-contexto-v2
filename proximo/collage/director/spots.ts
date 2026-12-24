import { Vector3 } from "three";
import { BOARD_Z, FIGURE_HEIGHT, MYSTERY_Z, RIM_HEIGHT, type StageContext, type StageSpot } from "../contract";
import type { Court } from "./show";

export interface Spots { hoop: StageSpot | null; mystery: StageSpot | null; newest: StageSpot | null }

const corner = new Vector3();

/** The box in window pixels around an upright sheet of paper. */
function boxOf(stage: StageContext, x: number, z: number, half: number, from: number, to: number): StageSpot {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const side of [-half, half]) for (const y of [from, to]) {
    const at = stage.rig.screenOf(corner.set(x + side, y, z));
    [left, right, top, bottom] = [Math.min(left, at.x), Math.max(right, at.x), Math.min(top, at.y), Math.max(bottom, at.y)];
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Where the things are that must always be in sight. Only for tests, and only worked out when somebody asks. */
export function findSpots(stage: StageContext, court: Court): Spots {
  const newest = court.newest ? court.spots.get(court.newest) : undefined;
  if (court.round === 0) return { hoop: null, mystery: null, newest: null };
  return {
    hoop: boxOf(stage, 0, BOARD_Z, 0.9, RIM_HEIGHT - 0.3, RIM_HEIGHT + 1.1),
    mystery: boxOf(stage, 0, MYSTERY_Z, 0.45, 0, FIGURE_HEIGHT),
    newest: newest ? boxOf(stage, newest.x, newest.z, 0.45, newest.y, newest.y + FIGURE_HEIGHT) : null,
  };
}
