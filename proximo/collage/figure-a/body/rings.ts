import { DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";

export const RING_TEXELS = 6;
const STRIDE = RING_TEXELS * 4;

/** Which muscles a ring is pushed out by. Packed as first * 64 + count. */
export const range = (first: number, end: number): number => first * 64 + Math.min(63, Math.max(0, end - first));

/**
 * The hoops a limb is wrapped around. Every point of the mesh sits on one of them and shoots outward until it leaves the flesh, so the mesh
 * itself never has to be bent. Rings are written anew for each pose.
 */
export class Rings {
  readonly data: Float32Array<ArrayBuffer>;
  readonly texture: DataTexture;

  constructor(total: number) {
    this.data = new Float32Array(total * STRIDE);
    this.texture = new DataTexture(this.data, RING_TEXELS, total, RGBAFormat, FloatType);
    this.texture.minFilter = NearestFilter;
    this.texture.magFilter = NearestFilter;
    this.texture.generateMipmaps = false;
  }

  upload(): void { this.texture.needsUpdate = true; }

  /** Middle, first axis, second axis (each three numbers), how far a point may travel, the two ranges, and how much cloth to add. */
  put(
    index: number, cx: number, cy: number, cz: number, reach: number, ux: number, uy: number, uz: number, own: number,
    vx: number, vy: number, vz: number, shared: number, extra: number, along: number, share: number,
  ): void {
    const d = this.data;
    const at = index * STRIDE;
    d[at] = cx; d[at + 1] = cy; d[at + 2] = cz; d[at + 3] = reach;
    d[at + 4] = ux; d[at + 5] = uy; d[at + 6] = uz; d[at + 7] = own;
    d[at + 8] = vx; d[at + 9] = vy; d[at + 10] = vz; d[at + 11] = shared;
    d[at + 12] = 0; d[at + 13] = 0; d[at + 14] = 0; d[at + 15] = extra;
    d[at + 16] = along; d[at + 17] = share; d[at + 18] = 0; d[at + 19] = 0;
    d[at + 20] = 1; d[at + 21] = 0; d[at + 22] = 0; d[at + 23] = 0;
  }

  /** Let points travel less far along the first axis than along the second, 1 is a circle. */
  oval(index: number, share: number): void { this.data[index * STRIDE + 20] = share; }

  /** Changes the shared range of a ring. */
  share(index: number, packed: number): void { this.data[index * STRIDE + 11] = packed; }

  /** A third range of muscles, for cloth that lies on more than one part of the body. */
  third(index: number, packed: number): void { this.data[index * STRIDE + 21] = packed; }

  /** One coordinate of the middle of a ring. */
  middle(index: number, axis: number): number { return this.data[index * STRIDE + axis] as number; }

  /** Pulls a ring together to a point, so nothing of it is seen. */
  close(index: number): void { this.data[index * STRIDE + 3] = 0; }

  /** Lean the rays of a ring: they no longer lie flat but open like an umbrella. */
  lean(index: number, x: number, y: number, z: number): void {
    const at = index * STRIDE + 12;
    this.data[at] = x; this.data[at + 1] = y; this.data[at + 2] = z;
  }

  /** Two free numbers for the material. */
  note(index: number, first: number, second: number): void {
    const at = index * STRIDE + 18;
    this.data[at] = first; this.data[at + 1] = second;
  }

  dispose(): void { this.texture.dispose(); }
}
