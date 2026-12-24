import {
  BufferGeometry,
  DynamicDrawUsage,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Uint16BufferAttribute,
  Vector3,
} from "three";
import type { Quat, Vec3 } from "../contract/figure";

export const v = (point: Vec3): Vector3 => new Vector3(...point);
export const rotate = (q: Quat, x: number, y: number, z: number): Vector3 =>
  new Vector3(x, y, z).applyQuaternion({ x: q[0], y: q[1], z: q[2], w: q[3] });
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number): number => Math.min(1, Math.max(0, x));
export const hump = (x: number): number => Math.max(0, 1 - x * x) ** 2;
export interface Axes {
  x: Vector3;
  y: Vector3;
  z: Vector3;
}

export function frame(a: Vector3, b: Vector3, forward = new Vector3(0, 0, 1)): Axes {
  const y = b.clone().sub(a).normalize();
  const x = forward.clone().cross(y);
  if (x.lengthSq() < 0.00001) x.set(1, 0, 0);
  x.normalize();
  return { x, y, z: y.clone().cross(x) };
}

export const enum Surface {
  Skin,
  Shirt,
  Shorts,
  FarShorts,
  Sock = 7,
  Shoe,
  Waist,
  Finger,
  Sleeve,
  Tongue,
  Lace,
  Arm,
  Leg,
  Band,
}

const stride = 9;
type Sculpt = (x: number, z: number, angle: number, point: Vector3) => void;
const circles = new Map<number, Float32Array>();
function circle(n: number): Float32Array {
  const found = circles.get(n);
  if (found) return found;
  const angles = new Float32Array(3 * (n + 1));
  for (let i = 0; i <= n; i++) {
    const a = (i / n - 0.5) * Math.PI * 2;
    angles.set([Math.sin(a), Math.cos(a), a], i * 3);
  }
  circles.set(n, angles);
  return angles;
}

/** A whole pose in one dynamic buffer. Positions, central-difference normals, local coordinates and fabric id. */
export class Loft {
  readonly geometry = new BufferGeometry();
  readonly data = new Float32Array(24000 * stride);
  private readonly stream = new InterleavedBuffer(this.data, stride).setUsage(DynamicDrawUsage);
  private readonly triangles = new Uint16BufferAttribute(144000, 1).setUsage(DynamicDrawUsage);
  detail: "hero" | "court" | "small" = "hero";
  tension = 0;
  readonly drape = [0, 0];
  count = 0;
  indices = 0;
  private start = 0;
  private n = 0;
  private kind = Surface.Skin;
  direction = 1;
  private readonly p = new Vector3();
  loX = 0;
  loY = 0;
  hiX = 0;
  hiY = 0;

  constructor() {
    this.geometry.setAttribute("position", new InterleavedBufferAttribute(this.stream, 3, 0));
    this.geometry.setAttribute("normal", new InterleavedBufferAttribute(this.stream, 3, 3));
    this.geometry.setAttribute("cloth", new InterleavedBufferAttribute(this.stream, 3, 6));
    this.geometry.setIndex(this.triangles);
    this.clear();
  }

  clear(): void {
    this.loX = this.loY = Infinity;
    this.hiX = this.hiY = -Infinity;
    this.count = this.indices = 0;
  }

  begin(sides: number, kind: Surface, orientation = 1): void {
    this.direction = orientation;
    // The last is indexed by shoe pattern stations. All other rings can shed
    // subdivisions as they recede without changing the muscle profiles.
    const fewer = this.detail === "small";
    this.n =
      this.detail === "hero" || kind === Surface.Shoe
        ? sides
        : sides <= 9
          ? fewer
            ? 5
            : 6
          : Math.max(8, Math.round(sides * (fewer ? 0.116 : 0.16)) * 4);
    this.kind = kind;
    this.start = this.count;
  }

  ring(origin: Vector3, axes: Axes, w: number, d: number, t: number, sculpt?: Sculpt): void {
    const samples = circle(this.n);
    const { x, y, z } = axes;
    const { p, data } = this;
    for (let i = 0; i <= this.n; i++) {
      const sx = samples[3 * i]!,
        sz = samples[3 * i + 1]!,
        angle = samples[3 * i + 2]!;
      p.set(sx * w, 0, sz * d);
      if (sculpt) sculpt(sx, sz, angle, p);
      const k = this.count++ * stride;
      const px = (data[k] = origin.x + x.x * p.x + y.x * p.y + z.x * p.z);
      const py = (data[k + 1] = origin.y + x.y * p.x + y.y * p.y + z.y * p.z);
      data[k + 2] = origin.z + x.z * p.x + y.z * p.y + z.z * p.z;
      data[k + 6] = angle * this.direction;
      data[k + 7] = t;
      data[k + 8] = this.kind;
      this.loX = Math.min(this.loX, px);
      this.loY = Math.min(this.loY, py);
      this.hiX = Math.max(this.hiX, px);
      this.hiY = Math.max(this.hiY, py);
    }
  }

  end(): void {
    const { data, n, count, start } = this;
    const row = n + 1,
      indices = this.triangles.array;
    let idx = this.indices;
    for (let j = start; j < count; j += row) {
      for (let i = 0; i <= n; i++) {
        const vertex = j + i;
        const left = (i === 0 ? j + n - 1 : vertex - 1) * stride;
        const right = (i === n ? j + 1 : vertex + 1) * stride;
        const top = (j === start ? vertex : vertex - row) * stride;
        const bottom = (j + row === count ? vertex : vertex + row) * stride;
        const ax = data[right]! - data[left]!,
          ay = data[right + 1]! - data[left + 1]!,
          az = data[right + 2]! - data[left + 2]!;
        const bx = data[bottom]! - data[top]!,
          by = data[bottom + 1]! - data[top + 1]!,
          bz = data[bottom + 2]! - data[top + 2]!;
        const k = vertex * stride;
        data[k + 3] = az * by - ay * bz;
        data[k + 4] = ax * bz - az * bx;
        data[k + 5] = ay * bx - ax * by;
        if (i === n || j === start) continue;
        indices[idx++] = vertex - row;
        indices[idx++] = vertex;
        indices[idx++] = vertex + 1;
        indices[idx++] = vertex - row;
        indices[idx++] = vertex + 1;
        indices[idx++] = vertex + 1 - row;
      }
    }
    this.indices = idx;
  }

  finish(): void {
    if (this.count * stride > this.data.length) throw new RangeError("Pose exceeds vertex budget");
    this.geometry.setDrawRange(0, this.indices);
    this.triangles.clearUpdateRanges();
    this.triangles.addUpdateRange(0, this.indices);
    this.triangles.needsUpdate = true;
    this.stream.clearUpdateRanges();
    this.stream.addUpdateRange(0, this.count * stride);
    this.stream.needsUpdate = true;
  }
}
