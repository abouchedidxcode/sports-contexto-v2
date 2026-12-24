import type { Vec3 } from "../../contract";
import { MOST_RINGS, PATCHES, patchIndex, type Patch } from "./patches";

/**
 * Where each sheet starts from: a chain of rings inside the solid. Every ring throws rays outwards, and the graphics card finds where each ray
 * leaves the solid. Four texels a ring: middle and first guess, right and furthest reach, front and place along the limb, tilt towards the end.
 */
export class Rails {
  readonly width = MOST_RINGS * 4;
  readonly height = PATCHES.length;
  readonly data = new Float32Array(MOST_RINGS * 4 * PATCHES.length * 4);

  ring(patch: Patch, index: number, middle: Vec3, right: Vec3, front: Vec3, guess: number, reach: number, along: number, tilt?: Vec3): void {
    const at = (patchIndex(patch) * MOST_RINGS + index) * 16;
    const { data } = this;
    data[at] = middle[0]; data[at + 1] = middle[1]; data[at + 2] = middle[2]; data[at + 3] = guess;
    data[at + 4] = right[0]; data[at + 5] = right[1]; data[at + 6] = right[2]; data[at + 7] = reach;
    data[at + 8] = front[0]; data[at + 9] = front[1]; data[at + 10] = front[2]; data[at + 11] = along;
    data[at + 12] = tilt ? tilt[0] : 0; data[at + 13] = tilt ? tilt[1] : 0; data[at + 14] = tilt ? tilt[2] : 0; data[at + 15] = 0;
  }

  /** The sheet of this ring may not go further than `distance` in this direction. Used where two trouser legs touch. */
  fence(patch: Patch, index: number, way: Vec3, distance: number): void {
    const at = (patchIndex(patch) * MOST_RINGS + index) * 16 + 12;
    this.data[at] = way[0]; this.data[at + 1] = way[1]; this.data[at + 2] = way[2]; this.data[at + 3] = distance;
  }
}
