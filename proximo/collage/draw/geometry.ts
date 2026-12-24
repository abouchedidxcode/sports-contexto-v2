import type { CutShape, Point } from "../contract/paper";

export type { CutShape, Point };
export interface Box { x: number; y: number; width: number; height: number }

const trim = (value: number, digits: number): string => {
  const text = value.toFixed(digits).replace(/\.?0+$/, "");
  return text === "-0" || text === "" ? "0" : text.replace(/^(-?)0\./, "$1.");
};

/** Points to SVG path data. Steps are relative, which keeps long torn edges short. `digits` is how many decimals survive. */
export function pathOf(points: readonly Point[], closed = true, digits = 2): string {
  const first = points[0];
  if (!first) return "";
  const grid = 10 ** digits;
  let atX = Math.round(first[0] * grid);
  let atY = Math.round(first[1] * grid);
  let out = `M${trim(atX / grid, digits)} ${trim(atY / grid, digits)}l`;
  let empty = true;
  for (let i = 1; i < points.length; i++) {
    const point = points[i] as Point;
    const x = Math.round(point[0] * grid);
    const y = Math.round(point[1] * grid);
    if (x === atX && y === atY) continue;
    const dy = trim((y - atY) / grid, digits);
    out += `${empty ? "" : " "}${trim((x - atX) / grid, digits)}${dy.startsWith("-") ? "" : " "}${dy}`;
    empty = false;
    atX = x;
    atY = y;
  }
  return empty ? "" : out + (closed ? "z" : "");
}

/** A smooth curve through the points (Catmull-Rom), as SVG path data. */
export function curveOf(points: readonly Point[], closed = false, digits = 2, tension = 1): string {
  const count = points.length;
  if (count < 2) return "";
  const get = (i: number): Point => points[closed ? (i + count) % count : Math.min(count - 1, Math.max(0, i))] as Point;
  const put = (x: number, y: number): string => `${trim(x, digits)} ${trim(y, digits)}`;
  let out = `M${put(...get(0))}`;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [ax, ay] = get(i - 1);
    const [bx, by] = get(i);
    const [cx, cy] = get(i + 1);
    const [dx, dy] = get(i + 2);
    const pull = tension / 6;
    out += `C${put(bx + (cx - ax) * pull, by + (cy - ay) * pull)} ${put(cx - (dx - bx) * pull, cy - (dy - by) * pull)} ${put(cx, cy)}`;
  }
  return closed ? `${out}z` : out;
}

/** Points on a smooth curve through `points`, `per` of them for every stretch. */
export function smoothPoints(points: readonly Point[], per = 8, closed = false): Point[] {
  const count = points.length;
  if (count < 3) return [...points];
  const get = (i: number): Point => points[closed ? (i + count) % count : Math.min(count - 1, Math.max(0, i))] as Point;
  const out: Point[] = [];
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [ax, ay] = get(i - 1);
    const [bx, by] = get(i);
    const [cx, cy] = get(i + 1);
    const [dx, dy] = get(i + 2);
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const blend = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([blend(ax, bx, cx, dx), blend(ay, by, cy, dy)]);
    }
  }
  if (!closed) out.push(get(count - 1));
  return out;
}

export function lengthOf(points: readonly Point[], closed = false): number {
  let total = 0;
  for (let i = 1; i < points.length + (closed ? 1 : 0); i++) {
    const from = points[i - 1] as Point;
    const to = points[i % points.length] as Point;
    total += Math.hypot(to[0] - from[0], to[1] - from[1]);
  }
  return total;
}

/** The same line with a point every `step`. Ends stay where they are. */
export function resample(points: readonly Point[], step: number): Point[] {
  const total = lengthOf(points);
  const count = Math.max(1, Math.round(total / step));
  const pace = total / count;
  const out: Point[] = [points[0] as Point];
  let due = pace;
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1] as Point;
    const to = points[i] as Point;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    while (due <= walked + length + 1e-9 && out.length < count) {
      const share = length === 0 ? 0 : (due - walked) / length;
      out.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
      due += pace;
    }
    walked += length;
  }
  out.push(points[points.length - 1] as Point);
  return out;
}

/** Leaves out points that change the line by less than `tolerance` (Ramer-Douglas-Peucker). */
export function simplify(points: readonly Point[], tolerance: number): Point[] {
  const count = points.length;
  if (count < 3) return [...points];
  const keep = new Uint8Array(count);
  keep[0] = 1;
  keep[count - 1] = 1;
  const stack: [number, number][] = [[0, count - 1]];
  for (let span = stack.pop(); span; span = stack.pop()) {
    const [first, last] = span;
    const [ax, ay] = points[first] as Point;
    const [bx, by] = points[last] as Point;
    const dx = bx - ax;
    const dy = by - ay;
    const long = dx * dx + dy * dy;
    let worst = tolerance;
    let at = -1;
    for (let i = first + 1; i < last; i++) {
      const [x, y] = points[i] as Point;
      const share = long === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long));
      const away = Math.hypot(x - ax - dx * share, y - ay - dy * share);
      if (away > worst) { worst = away; at = i; }
    }
    if (at > 0) { keep[at] = 1; stack.push([first, at], [at, last]); }
  }
  return points.filter((_, i) => keep[i] === 1);
}

export function boundsOf(...groups: readonly (readonly Point[])[]): Box {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const points of groups) for (const [x, y] of points) {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  return left > right ? { x: 0, y: 0, width: 0, height: 0 } : { x: left, y: top, width: right - left, height: bottom - top };
}

/** Twice the signed area. Positive is clockwise on a screen, where y points down. */
export function turnOf(points: readonly Point[]): number {
  let sum = 0;
  points.forEach(([x, y], i) => { const [nextX, nextY] = points[(i + 1) % points.length] as Point; sum += x * nextY - nextX * y; });
  return sum;
}

/** Fractions of a picture, y down, as `PaperKit.piece` wants them. */
export function cutShapeOf(points: readonly Point[], width: number, height: number): CutShape {
  return { aspect: width / height, outline: points.map(([x, y]) => [x / width, y / height] as const) };
}

/**
 * Takes the small loops out of a closed outline that crosses itself, which happens where a corner was moved inwards.
 * The number of points stays the same, so lists that belong together still do. `look` is how many points ahead a loop may close.
 */
export function unlooped(points: readonly Point[], look = 60): Point[] {
  const out = points.map(([x, y]): Point => [x, y]);
  const count = out.length;
  const ahead = Math.min(look, Math.floor(count / 2) - 1);
  for (let i = 0; i < count; i++) {
    const a = out[i] as Point;
    const b = out[(i + 1) % count] as Point;
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    if (dx === 0 && dy === 0) continue;
    // The farthest crossing wins, so nested loops go in one step.
    for (let step = ahead; step >= 2; step--) {
      const c = out[(i + step) % count] as Point;
      const d = out[(i + step + 1) % count] as Point;
      const [ex, ey] = [d[0] - c[0], d[1] - c[1]];
      const cross = dx * ey - dy * ex;
      if (cross === 0) continue;
      const share = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / cross;
      const other = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / cross;
      if (share <= 0 || share > 1 || other < 0 || other >= 1) continue;
      const meet: Point = [a[0] + dx * share, a[1] + dy * share];
      for (let k = 1; k <= step; k++) out[(i + k) % count] = [meet[0], meet[1]];
      break;
    }
  }
  return out;
}
