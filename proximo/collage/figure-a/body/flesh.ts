import { DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";
import type { Frame } from "./frame";

/** Numbers per muscle: five texels of four. The shader reads the same layout, see print/field.glsl.ts. */
export const MUSCLE_TEXELS = 5;
const STRIDE = MUSCLE_TEXELS * 4;
export const MUSCLE_LIMIT = 256;

/**
 * Every bone, muscle and volume of cloth in the current pose. Each one runs from a point on one bone to a point on another, so it stretches,
 * bunches and turns with the pose by itself. The graphics card melts them together into one skin.
 */
export class Flesh {
  readonly data = new Float32Array(MUSCLE_LIMIT * STRIDE);
  readonly texture = new DataTexture(this.data, MUSCLE_TEXELS, MUSCLE_LIMIT, RGBAFormat, FloatType);
  count = 0;
  private last = 0;

  constructor() {
    this.texture.minFilter = NearestFilter;
    this.texture.magFilter = NearestFilter;
    this.texture.generateMipmaps = false;
  }

  begin(): void { this.count = 0; }
  upload(): void { this.texture.needsUpdate = true; }

  /**
   * From a point on one bone to a point on another, with a radius at each end, a belly in between and a softness for the seam where it joins
   * what is already there. A negative softness carves instead of adding.
   */
  add(from: Frame, ax: number, ay: number, az: number, ra: number, to: Frame, bx: number, by: number, bz: number, rb: number, soft: number, belly = 0, bellyAt = 0.5): this {
    if (this.count >= MUSCLE_LIMIT) return this;
    const d = this.data;
    const at = this.count++ * STRIDE;
    this.last = at;
    for (let axis = 0; axis < 3; axis++) {
      d[at + axis] = from.point(axis, ax, ay, az);
      d[at + 4 + axis] = to.point(axis, bx, by, bz);
      d[at + 8 + axis] = 0;
      d[at + 12 + axis] = 0;
    }
    d[at + 3] = ra; d[at + 7] = rb;
    d[at + 11] = 0; d[at + 15] = belly;
    d[at + 16] = bellyAt; d[at + 17] = soft; d[at + 18] = 0; d[at + 19] = 0;
    return this;
  }

  /** Squash the last one along a direction: 0.5 is half as thick that way. */
  flat(frame: Frame, x: number, y: number, z: number, share: number): this {
    const d = this.data;
    const size = Math.hypot(x, y, z) || 1;
    for (let axis = 0; axis < 3; axis++) d[this.last + 8 + axis] = frame.way(axis, x / size, y / size, z / size);
    d[this.last + 11] = 1 / share - 1;
    return this;
  }

  /** Bend the last one: its middle moves by this much. */
  bow(frame: Frame, x: number, y: number, z: number): this {
    const d = this.data;
    for (let axis = 0; axis < 3; axis++) d[this.last + 12 + axis] = frame.way(axis, x, y, z);
    return this;
  }

  /** Length of the last one, for volume that stays the same when a muscle shortens. */
  span(): number {
    const d = this.data;
    const at = this.last;
    return Math.hypot((d[at + 4] as number) - (d[at] as number), (d[at + 5] as number) - (d[at + 1] as number), (d[at + 6] as number) - (d[at + 2] as number));
  }

  dispose(): void { this.texture.dispose(); }
}
