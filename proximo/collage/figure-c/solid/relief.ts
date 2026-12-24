import { Flesh, SPINDLES, type Spindle } from "./flesh";

const WIDTH = 16;
/** Spindles this far beside a place still swell the skin there. */
const BESIDE = 0.035;

/**
 * The hidden solid once more, for the processor: how far towards the viewer it comes at a place of the picture. The same sums as glsl/flesh.ts, but only
 * asked at the few places where an arm, a hand or a ball lies on the body.
 */
export class Relief {
  private readonly flesh = new Flesh();
  private readonly near = new Uint16Array(SPINDLES);
  private count = 0;
  private sharp = 30;
  private slope = 1;
  private front = -Infinity;
  private back = Infinity;
  /** Spindles that do not count, first and how many: an arm does not lie on its own shoulder. */
  skip: readonly [number, number] = [0, 0];

  get rows(): number { return this.flesh.count; }
  begin(sharp: number): void { this.flesh.clear(); this.sharp = sharp; this.skip = [0, 0]; }
  add(spindles: readonly Spindle[]): void { this.flesh.addAll(spindles); }
  /** Forgets everything that was added after the first `rows`. */
  shorten(rows: number): void { this.flesh.count = Math.min(this.flesh.count, rows); }

  /** Is there anything at this place? */
  hit(x: number, y: number): boolean {
    const { data, count } = this.flesh;
    const [first, many] = this.skip;
    this.front = -Infinity;
    this.back = Infinity;
    this.count = 0;
    for (let row = 0, at = 0; row < count; row++, at += WIDTH) {
      if (row >= first && row < first + many) continue;
      const px = x - (data[at] as number), py = y - (data[at + 1] as number);
      const dx = data[at + 4] as number, dy = data[at + 5] as number, dz = data[at + 6] as number;
      const flat = dx * dx + dy * dy;
      const share = flat > 1e-9 ? Math.min(1, Math.max(0, (px * dx + py * dy) / flat)) : 0.5;
      const ex = px - dx * share, ey = py - dy * share;
      const most = Math.max(data[at + 3] as number, data[at + 7] as number) + Math.max(0, data[at + 11] as number) + BESIDE;
      if (ex * ex + ey * ey > most * most) continue;
      this.near[this.count++] = at;
      const found = this.slice(at, px, py, share);
      if (dz * dz <= flat * 0.1) continue;
      /* On a spindle that leans towards us the nearest slice lies a little further along, and its end is a ball of its own. */
      if (found !== null) this.slice(at, px, py, Math.min(1, Math.max(0, (px * dx + py * dy + found * dz) * (data[at + 12] as number))));
      this.slice(at, px, py, 0);
      this.slice(at, px, py, 1);
    }
    return this.front > this.back;
  }

  /** The middle between front and back at the place that was hit. What is behind it belongs behind the body. */
  get middle(): number { return (this.front + this.back) / 2; }
  get rear(): number { return this.back; }

  /** The melted front at the place that was hit. */
  top(x: number, y: number): number {
    let z = this.front + 0.05;
    for (let step = 0; step < 4; step++) z -= this.away(x, y, z) / Math.max(this.slope, 0.35);
    return Math.max(z, this.front);
  }

  /** Front and back of one ball of a spindle. Returns the front, measured from where the spindle starts. */
  private slice(at: number, px: number, py: number, share: number): number | null {
    const { data } = this.flesh;
    const radius = this.radius(at, share);
    const qx = px - (data[at + 4] as number) * share, qy = py - (data[at + 5] as number) * share;
    const cx = data[at + 8] as number, cy = data[at + 9] as number, cz = data[at + 10] as number;
    const across = cx * qx + cy * qy;
    const full = 1 + cz * cz, half = cz * across, rest = qx * qx + qy * qy + across * across - radius * radius;
    const inside = half * half - full * rest;
    if (inside < 0) return null;
    const root = Math.sqrt(inside);
    const from = (data[at + 6] as number) * share;
    const base = (data[at + 2] as number) + from;
    this.front = Math.max(this.front, base + (root - half) / full);
    this.back = Math.min(this.back, base - (root + half) / full);
    return from + (root - half) / full;
  }

  private radius(at: number, share: number): number {
    const { data } = this.flesh;
    const peak = data[at + 13] as number;
    const swell = share < peak ? share / peak : (1 - share) / (1 - peak);
    return (data[at + 3] as number) * (1 - share) + (data[at + 7] as number) * share + (data[at + 11] as number) * swell * swell * (3 - 2 * swell);
  }

  /** Distance to the melted surface. Leaves in `slope` how fast it grows towards the viewer. */
  private away(x: number, y: number, z: number): number {
    const { data } = this.flesh;
    const { sharp, near } = this;
    let total = 1e-30, lean = 0;
    for (let index = 0; index < this.count; index++) {
      const at = near[index] as number;
      const px = x - (data[at] as number), py = y - (data[at + 1] as number), pz = z - (data[at + 2] as number);
      const dx = data[at + 4] as number, dy = data[at + 5] as number, dz = data[at + 6] as number;
      const share = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) * (data[at + 12] as number)));
      const qx = px - dx * share, qy = py - dy * share, qz = pz - dz * share;
      const cx = data[at + 8] as number, cy = data[at + 9] as number, cz = data[at + 10] as number;
      const across = cx * qx + cy * qy + cz * qz;
      const mx = qx + cx * across, my = qy + cy * across, mz = qz + cz * across;
      const long = Math.sqrt(qx * mx + qy * my + qz * mz + 1e-9);
      const steep = Math.sqrt(mx * mx + my * my + mz * mz) / long + 1e-6;
      const weight = Math.exp((-sharp * (long - this.radius(at, share))) / steep);
      total += weight;
      lean += (mz / long / steep) * weight;
    }
    this.slope = lean / total;
    return -Math.log(total) / sharp;
  }
}
