/** One vertex while cutting: x, y, tilt of the surface to the right and up, distance from the tear, face, height above the sheet. */
export const STRIDE = 7;

/** A growing list of triangles in one plain array, reused from cut to cut so cutting makes no garbage. */
export class TriangleList {
  data = new Float32Array(STRIDE * 3 * 1024);
  /** Numbers in use. */
  size = 0;

  clear(): void { this.size = 0; }

  room(numbers: number): void {
    if (this.size + numbers <= this.data.length) return;
    const bigger = new Float32Array(Math.max(this.data.length * 2, this.size + numbers));
    bigger.set(this.data.subarray(0, this.size));
    this.data = bigger;
  }

  vertex(x: number, y: number, tiltX: number, tiltY: number, depth: number, face: number, rise: number): void {
    const { data } = this;
    let at = this.size;
    data[at++] = x; data[at++] = y; data[at++] = tiltX; data[at++] = tiltY; data[at++] = depth; data[at++] = face; data[at++] = rise;
    this.size = at;
  }

  copy(from: Float32Array, at: number): void {
    const { data } = this;
    let to = this.size;
    for (let i = 0; i < STRIDE; i++) data[to++] = from[at + i] as number;
    this.size = to;
  }

  /** The point where the line cuts the side from `a` to `b`. */
  mix(from: Float32Array, a: number, b: number, share: number): void {
    const { data } = this;
    let to = this.size;
    for (let i = 0; i < STRIDE; i++) { const start = from[a + i] as number; data[to++] = start + ((from[b + i] as number) - start) * share; }
    /* The face is a name, not an amount. */
    data[to - STRIDE + 5] = from[a + 5] as number;
    this.size = to;
  }
}

const NEAR = 1e-6;

/** Cut every triangle along one straight line across the sheet, so the paper can fold there. The line is where `x * wayX + y * wayY` is `line`. */
export function splitAlong(source: TriangleList, target: TriangleList, wayX: number, wayY: number, line: number): void {
  target.clear();
  target.room(source.size * 3);
  const from = source.data;
  for (let at = 0; at < source.size; at += STRIDE * 3) {
    const corner = [at, at + STRIDE, at + STRIDE * 2] as const;
    const side = (index: number): number => { const point = corner[index] as number; const value = (from[point] as number) * wayX + (from[point + 1] as number) * wayY - line; return Math.abs(value) < NEAR ? 0 : value; };
    const [a, b, c] = [side(0), side(1), side(2)];
    if (Math.max(a, b, c) <= 0 || Math.min(a, b, c) >= 0) { target.copy(from, corner[0]); target.copy(from, corner[1]); target.copy(from, corner[2]); continue; }
    /* Turn the triangle until its first corner is alone on its side of the line, or lies on it. */
    const first = a === 0 || (b !== 0 && c !== 0 && b > 0 === c > 0) ? 0 : b === 0 || (a !== 0 && c !== 0 && a > 0 === c > 0) ? 1 : 2;
    const values = [a, b, c] as const;
    const [p, q, r] = [corner[first] as number, corner[(first + 1) % 3] as number, corner[(first + 2) % 3] as number];
    const [sp, sq, sr] = [values[first] as number, values[(first + 1) % 3] as number, values[(first + 2) % 3] as number];
    if (sp === 0) {
      const share = sq / (sq - sr);
      target.copy(from, p); target.copy(from, q); target.mix(from, q, r, share);
      target.copy(from, p); target.mix(from, q, r, share); target.copy(from, r);
      continue;
    }
    const toQ = sp / (sp - sq);
    const toR = sp / (sp - sr);
    target.copy(from, p); target.mix(from, p, q, toQ); target.mix(from, p, r, toR);
    target.mix(from, p, q, toQ); target.copy(from, q); target.copy(from, r);
    target.mix(from, p, q, toQ); target.copy(from, r); target.mix(from, p, r, toR);
  }
}

/** Keep the triangles beyond a line the list has already been split along. */
export function keepBeyond(source: TriangleList, target: TriangleList, wayX: number, wayY: number, line: number): void {
  target.clear();
  target.room(source.size);
  const from = source.data;
  for (let at = 0; at < source.size; at += STRIDE * 3) {
    let sum = 0;
    for (let i = 0; i < 3; i++) sum += (from[at + i * STRIDE] as number) * wayX + (from[at + i * STRIDE + 1] as number) * wayY;
    if (sum / 3 > line) for (let i = 0; i < 3; i++) target.copy(from, at + i * STRIDE);
  }
}
