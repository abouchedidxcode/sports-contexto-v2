import type { Quat, Vec3 } from "../../contract";

/** A place and a turn on the skeleton. Local x always points away from the middle of the body, so left and right share one set of numbers. */
export class Frame {
  readonly at = new Float64Array(3);
  /** Columns: local x, y, z in figure space. */
  readonly axes = new Float64Array(9);
  lateral = 1;

  set(at: Vec3, turn: Quat, lateral = 1): this {
    const [x, y, z, w] = turn;
    const m = this.axes;
    m[0] = (1 - 2 * (y * y + z * z)) * lateral; m[1] = 2 * (x * y + w * z) * lateral; m[2] = 2 * (x * z - w * y) * lateral;
    m[3] = 2 * (x * y - w * z); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z + w * x);
    m[6] = 2 * (x * z + w * y); m[7] = 2 * (y * z - w * x); m[8] = 1 - 2 * (x * x + y * y);
    this.at[0] = at[0]; this.at[1] = at[1]; this.at[2] = at[2];
    this.lateral = lateral;
    return this;
  }

  /** One coordinate (0, 1 or 2) of a local point in figure space. */
  point(axis: number, x: number, y: number, z: number): number {
    const m = this.axes;
    return (this.at[axis] as number) + (m[axis] as number) * x + (m[axis + 3] as number) * y + (m[axis + 6] as number) * z;
  }

  /** One coordinate of a local direction in figure space. */
  way(axis: number, x: number, y: number, z: number): number {
    const m = this.axes;
    return (m[axis] as number) * x + (m[axis + 3] as number) * y + (m[axis + 6] as number) * z;
  }

  /** One coordinate (0, 1 or 2) of a figure space point as seen from this frame. */
  local(axis: number, x: number, y: number, z: number): number {
    const m = this.axes;
    const row = axis * 3;
    return (m[row] as number) * (x - (this.at[0] as number)) + (m[row + 1] as number) * (y - (this.at[1] as number)) + (m[row + 2] as number) * (z - (this.at[2] as number));
  }

  /** Halfway between two turns, standing at the second one's place. Good for kneecaps and elbows. */
  between(first: Frame, second: Frame, share: number): this {
    const m = this.axes;
    for (let i = 0; i < 9; i++) m[i] = (first.axes[i] as number) * (1 - share) + (second.axes[i] as number) * share;
    const size = Math.hypot(m[3] as number, m[4] as number, m[5] as number) || 1;
    for (let i = 3; i < 6; i++) m[i] = (m[i] as number) / size;
    let dot = 0;
    for (let i = 0; i < 3; i++) dot += (m[6 + i] as number) * (m[3 + i] as number);
    for (let i = 0; i < 3; i++) m[6 + i] = (m[6 + i] as number) - dot * (m[3 + i] as number);
    const front = Math.hypot(m[6] as number, m[7] as number, m[8] as number) || 1;
    for (let i = 6; i < 9; i++) m[i] = (m[i] as number) / front;
    const s = second.lateral;
    m[0] = ((m[4] as number) * (m[8] as number) - (m[5] as number) * (m[7] as number)) * s;
    m[1] = ((m[5] as number) * (m[6] as number) - (m[3] as number) * (m[8] as number)) * s;
    m[2] = ((m[3] as number) * (m[7] as number) - (m[4] as number) * (m[6] as number)) * s;
    this.at.set(second.at);
    this.lateral = s;
    return this;
  }
}
