import type { Rings } from "./rings";

const POINTS = 8;
const same = (share: number): number => share;

/**
 * A line through the joints of a limb with rounded corners, and hoops threaded on it without any twist. Joints are given in order, each with
 * the radius of its bend.
 */
export class Path {
  private readonly p = new Float64Array(POINTS * 3);
  private readonly bend = new Float64Array(POINTS);
  private readonly starts = new Float64Array(POINTS);
  private readonly spot = new Float64Array(3);
  private readonly way = new Float64Array(3);
  count = 0;
  length = 0;

  begin(): this { this.count = 0; this.length = 0; return this; }

  to(x: number, y: number, z: number, bend = 0): this {
    const at = this.count * 3;
    if (this.count > 0) this.length += Math.hypot(x - (this.p[at - 3] as number), y - (this.p[at - 2] as number), z - (this.p[at - 1] as number));
    this.p[at] = x; this.p[at + 1] = y; this.p[at + 2] = z;
    this.bend[this.count] = bend;
    this.starts[this.count] = this.length;
    this.count++;
    return this;
  }

  /** Distance along the line at which a joint sits. */
  joint(index: number): number { return this.starts[index] as number; }

  /** Place and direction at a distance from the start. */
  private locate(distance: number): void {
    const { p, starts, bend, spot, way } = this;
    let piece = 0;
    while (piece < this.count - 2 && distance > (starts[piece + 1] as number)) piece++;
    const near = distance - (starts[piece] as number) < (starts[piece + 1] as number) - distance ? piece : piece + 1;
    const radius = near > 0 && near < this.count - 1 ? (bend[near] as number) : 0;
    const gap = distance - (starts[near] as number);
    if (radius > 0 && Math.abs(gap) < radius) {
      const t = (gap + radius) / (2 * radius);
      const before = near * 3 - 3; const middle = near * 3; const after = near * 3 + 3;
      const lengthIn = Math.max(1e-6, (starts[near] as number) - (starts[near - 1] as number));
      const lengthOut = Math.max(1e-6, (starts[near + 1] as number) - (starts[near] as number));
      for (let i = 0; i < 3; i++) {
        const comes = ((p[middle + i] as number) - (p[before + i] as number)) / lengthIn;
        const goes = ((p[after + i] as number) - (p[middle + i] as number)) / lengthOut;
        way[i] = comes * (1 - t) + goes * t;
        spot[i] = (p[middle + i] as number) - comes * radius * (1 - t) * (1 - t) + goes * radius * t * t;
      }
    } else {
      const size = Math.max(1e-6, (starts[piece + 1] as number) - (starts[piece] as number));
      const t = (distance - (starts[piece] as number)) / size;
      for (let i = 0; i < 3; i++) {
        const from = p[piece * 3 + i] as number; const to = p[piece * 3 + 3 + i] as number;
        spot[i] = from + (to - from) * t;
        way[i] = (to - from) / size;
      }
    }
    const size = Math.hypot(way[0] as number, way[1] as number, way[2] as number) || 1;
    for (let i = 0; i < 3; i++) way[i] = (way[i] as number) / size;
  }

  /**
   * Threads `amount` rings from `start` to `end`. `reach`, `own`, `shared` and `extra` are asked for each ring with its distance along the line.
   * The first axis starts as close as possible to the given direction.
   */
  thread(rings: Rings, first: number, amount: number, start: number, end: number, sx: number, sy: number, sz: number, ask: (distance: number, index: number) => readonly [number, number, number, number], spread: (share: number) => number = same): void {
    const { way, spot } = this;
    let ux = sx; let uy = sy; let uz = sz;
    for (let i = 0; i < amount; i++) {
      const even = i / (amount - 1);
      const distance = start + (end - start) * spread(even);
      this.locate(distance);
      const wx = way[0] as number; const wy = way[1] as number; const wz = way[2] as number;
      const dot = ux * wx + uy * wy + uz * wz;
      ux -= wx * dot; uy -= wy * dot; uz -= wz * dot;
      const size = Math.hypot(ux, uy, uz) || 1;
      ux /= size; uy /= size; uz /= size;
      const [reach, own, shared, extra] = ask(distance, i);
      rings.put(first + i, spot[0] as number, spot[1] as number, spot[2] as number, reach, ux, uy, uz, own, wy * uz - wz * uy, wz * ux - wx * uz, wx * uy - wy * ux, shared, extra, distance, even);
    }
  }
}
