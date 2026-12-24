import type { Vec3 } from "../../contract";

/**
 * The hidden solid. A body is a list of spindles: a muscle, a bone or a fold of cloth that runs from one point to another, is round or
 * flattened, and is thickest at its belly. Spindles that lie next to each other melt into one skin (see glsl/flesh.ts).
 */
export interface Spindle {
  from: Vec3;
  to: Vec3;
  /** Radius at both ends, in metres. */
  start: number;
  end: number;
  /** Extra radius at the belly, and where the belly is, 0 to 1. */
  belly?: number;
  peak?: number;
  /** Direction in which the spindle is flat, and how thick it is there compared with its width. */
  flat?: Vec3;
  thin?: number;
  /** Where spindles of different line groups meet, the pen draws a line. 0 never. */
  line?: number;
  /** How boldly, 0 to 1. */
  bold?: number;
}

export const SPINDLES = 256;
const WIDTH = 16;

export class Flesh {
  readonly data = new Float32Array(SPINDLES * WIDTH);
  count = 0;

  clear(): void { this.count = 0; }

  add(spindle: Spindle): void {
    if (this.count >= SPINDLES) return;
    const { from, to, start, end, belly = 0, peak = 0.5, flat, thin = 1, line = 0, bold = 1 } = spindle;
    const at = this.count++ * WIDTH;
    const { data } = this;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const squash = flat ? Math.sqrt(Math.max(0, 1 / (thin * thin) - 1)) : 0;
    data[at] = from[0]; data[at + 1] = from[1]; data[at + 2] = from[2]; data[at + 3] = start;
    data[at + 4] = dx; data[at + 5] = dy; data[at + 6] = dz; data[at + 7] = end;
    data[at + 8] = flat ? flat[0] * squash : 0; data[at + 9] = flat ? flat[1] * squash : 0; data[at + 10] = flat ? flat[2] * squash : 0; data[at + 11] = belly;
    data[at + 12] = 1 / Math.max(1e-6, dx * dx + dy * dy + dz * dz); data[at + 13] = peak; data[at + 14] = line; data[at + 15] = bold;
  }

  addAll(spindles: readonly Spindle[]): void { for (const spindle of spindles) this.add(spindle); }
}
