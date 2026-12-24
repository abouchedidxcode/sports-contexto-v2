import type { Point } from "../../contract/paper";

/** How one side of a ring is made: how far the sheet reaches out over the line and how far in the finished print begins. */
export interface Side { out: number; into: number; torn: boolean }

/** A closed line on the sheet with the cut line, the outermost line and the line where plain print begins. */
export interface Ring { count: number; x: Float32Array; y: Float32Array; outX: Float32Array; outY: Float32Array; inX: Float32Array; inY: Float32Array; normalX: Float32Array; normalY: Float32Array; torn: Uint8Array; source: Int32Array }

const make = (size: number): Ring => {
  const line = (): Float32Array => new Float32Array(size);
  return { count: 0, x: line(), y: line(), outX: line(), outY: line(), inX: line(), inY: line(), normalX: line(), normalY: line(), torn: new Uint8Array(size), source: new Int32Array(size) };
};

const pool: Ring[] = [];
/** Rings are kept and reused. `slot` 0 is the outline, the rest are holes. */
export function ringAt(slot: number, points: number): Ring {
  const kept = pool[slot];
  if (kept && kept.x.length >= points) return kept;
  const ring = make(Math.max(96, points));
  pool[slot] = ring;
  return ring;
}

/** Move a corner so that both of its sides move by the wanted amount. */
function corner(ring: Ring, before: number, at: number, a: number, b: number, intoX: Float32Array, intoY: Float32Array, limit: number): void {
  const [ax, ay, bx, by] = [ring.normalX[before] as number, ring.normalY[before] as number, ring.normalX[at] as number, ring.normalY[at] as number];
  const spread = ax * by - ay * bx;
  let x: number;
  let y: number;
  if (Math.abs(spread) < 0.12) {
    const middle = (a + b) / 2;
    const long = Math.hypot(ax + bx, ay + by) || 1;
    x = ((ax + bx) / long) * middle;
    y = ((ay + by) / long) * middle;
  } else {
    x = (a * by - b * ay) / spread;
    y = (b * ax - a * bx) / spread;
  }
  const far = Math.hypot(x, y);
  if (far > limit) { x *= limit / far; y *= limit / far; }
  intoX[at] = (ring.x[at] as number) + x;
  intoY[at] = (ring.y[at] as number) + y;
}

/** Lay a ring out in world units. The outline runs against the clock and holes run with it, so the paper is always on the left. */
export function layRing(ring: Ring, points: readonly Point[], width: number, height: number, origin: Point, hole: boolean, sideOf: (index: number) => Side): void {
  let area = 0;
  for (let i = 0; i < points.length; i++) { const [ax, ay] = points[i] as Point; const [bx, by] = points[(i + 1) % points.length] as Point; area += ax * by - bx * ay; }
  /* Picture space has y down, so a positive area is with the clock on the sheet. */
  const flip = area > 0 !== hole;
  const total = points.length;
  let count = 0;
  for (let i = 0; i < total; i++) {
    const index = flip ? total - 1 - i : i;
    const point = points[index] as Point;
    const x = (point[0] - origin[0]) * width;
    const y = (origin[1] - point[1]) * height;
    if (count && Math.hypot(x - (ring.x[count - 1] as number), y - (ring.y[count - 1] as number)) < 1e-5) continue;
    ring.x[count] = x;
    ring.y[count] = y;
    ring.source[count] = flip ? (index + total - 1) % total : index;
    count++;
  }
  if (count > 1 && Math.hypot((ring.x[0] as number) - (ring.x[count - 1] as number), (ring.y[0] as number) - (ring.y[count - 1] as number)) < 1e-5) count--;
  ring.count = count;
  const sides: Side[] = [];
  const long: number[] = [];
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    const [dx, dy] = [(ring.x[next] as number) - (ring.x[i] as number), (ring.y[next] as number) - (ring.y[i] as number)];
    const length = Math.hypot(dx, dy) || 1;
    ring.normalX[i] = dy / length;
    ring.normalY[i] = -dx / length;
    long.push(length);
    const side = sideOf(ring.source[i] as number);
    sides.push(side);
    ring.torn[i] = side.torn ? 1 : 0;
  }
  for (let i = 0; i < count; i++) {
    const before = (i + count - 1) % count;
    const [a, b] = [sides[before] as Side, sides[i] as Side];
    /* Never move a corner further than its short sides allow, or the lines would cross. */
    const short = Math.min(long[before] as number, long[i] as number);
    const calm = (into: number, torn: boolean): number => (torn ? into : Math.min(into, short * 0.4));
    corner(ring, before, i, a.out, b.out, ring.outX, ring.outY, Math.max(a.out, b.out) * 2.2);
    corner(ring, before, i, -calm(a.into, a.torn), -calm(b.into, b.torn), ring.inX, ring.inY, Math.max(a.into, b.into) * 2.2);
  }
}
