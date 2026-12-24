import type { Point } from "../geometry";

/** A window on a drawing. Pixel i,j looks at `x + (i + 0.5) / scale`, `y + (j + 0.5) / scale` in the drawing's own units. */
export interface View { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly scale: number }

/** Free space around a drawing: the same everywhere, or one number per side. */
export type Room = number | { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number };

/** A window that shows `box` with room around it. `scale` is pixels per unit. */
export function viewOf(box: { x: number; y: number; width: number; height: number }, scale: number, room: Room = 0): View {
  const { left, top, right, bottom } = typeof room === "number" ? { left: room, top: room, right: room, bottom: room } : room;
  const x = Math.floor((box.x - left) * scale) / scale;
  const y = Math.floor((box.y - top) * scale) / scale;
  return { x, y, scale, width: Math.max(1, Math.ceil((box.x + box.width + right - x) * scale)), height: Math.max(1, Math.ceil((box.y + box.height + bottom - y) * scale)) };
}

const SUB = 4;

/** How much of every pixel lies inside the outlines, 0 to 1, rule nonzero. Four lines per pixel row, exact along the row. */
export function coverageOf(outlines: readonly (readonly Point[])[], view: View): Float32Array {
  const { width, height, scale } = view;
  const out = new Float32Array(width * height);
  const rows: { at: number; way: number }[][] = Array.from({ length: height * SUB }, () => []);
  for (const points of outlines) {
    for (let i = 0; i < points.length; i++) {
      const from = points[i] as Point;
      const to = points[(i + 1) % points.length] as Point;
      let [ax, ay, bx, by] = [(from[0] - view.x) * scale, (from[1] - view.y) * scale * SUB, (to[0] - view.x) * scale, (to[1] - view.y) * scale * SUB];
      if (ay === by) continue;
      const way = ay < by ? 1 : -1;
      if (way < 0) [ax, ay, bx, by] = [bx, by, ax, ay];
      const slope = (bx - ax) / (by - ay);
      for (let row = Math.max(0, Math.ceil(ay - 0.5)); row < Math.min(rows.length, Math.ceil(by - 0.5)); row++) (rows[row] as { at: number; way: number }[]).push({ at: ax + (row + 0.5 - ay) * slope, way });
    }
  }
  rows.forEach((cuts, row) => {
    if (cuts.length < 2) return;
    cuts.sort((a, b) => a.at - b.at);
    const base = Math.floor(row / SUB) * width;
    let wind = 0;
    for (let i = 0; i < cuts.length - 1; i++) {
      wind += (cuts[i] as { way: number }).way;
      if (wind === 0) continue;
      const from = Math.max(0, (cuts[i] as { at: number }).at);
      const to = Math.min(width, (cuts[i + 1] as { at: number }).at);
      if (to <= from) continue;
      const [first, last] = [Math.floor(from), Math.min(width - 1, Math.floor(to))];
      if (first === last) { out[base + first] = (out[base + first] as number) + (to - from) / SUB; continue; }
      out[base + first] = (out[base + first] as number) + (first + 1 - from) / SUB;
      for (let x = first + 1; x < last; x++) out[base + x] = (out[base + x] as number) + 1 / SUB;
      out[base + last] = (out[base + last] as number) + (to - last) / SUB;
    }
  });
  for (let i = 0; i < out.length; i++) if ((out[i] as number) > 1) out[i] = 1;
  return out;
}

export interface Distances {
  /** Units to the nearest edge, above 0 inside, never more than `reach` either way. */
  readonly away: Float32Array;
  /** Which edge that was: index of its first point, -1 beyond reach. */
  readonly edge: Int32Array;
}

/** Signed distance to a closed outline, only near it, which is where paper gets interesting. */
export function distancesTo(points: readonly Point[], inside: Float32Array, view: View, reach: number): Distances {
  const { width, height, scale } = view;
  const far = reach * scale;
  const away = new Float32Array(width * height).fill(far * far);
  const edge = new Int32Array(width * height).fill(-1);
  const count = points.length;
  for (let i = 0; i < count; i++) {
    const from = points[i] as Point;
    const to = points[(i + 1) % count] as Point;
    const wx = (to[0] - from[0]) * scale;
    const wy = (to[1] - from[1]) * scale;
    // Long edges are walked in short pieces, so a slanted one does not visit the whole picture.
    const pieces = Math.max(1, Math.ceil(Math.hypot(wx, wy) / 14));
    const dx = wx / pieces;
    const dy = wy / pieces;
    const dd = dx * dx + dy * dy || 1;
    for (let piece = 0; piece < pieces; piece++) {
      const px = (from[0] - view.x) * scale - 0.5 + dx * piece;
      const py = (from[1] - view.y) * scale - 0.5 + dy * piece;
      const left = Math.max(0, Math.ceil(Math.min(px, px + dx) - far));
      const right = Math.min(width - 1, Math.floor(Math.max(px, px + dx) + far));
      const bottom = Math.min(height - 1, Math.floor(Math.max(py, py + dy) + far));
      for (let y = Math.max(0, Math.ceil(Math.min(py, py + dy) - far)); y <= bottom; y++) {
        const oy = y - py;
        for (let x = left, at = y * width + left; x <= right; x++, at++) {
          const ox = x - px;
          let t = (ox * dx + oy * dy) / dd;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = ox - dx * t;
          const ey = oy - dy * t;
          const near = ex * ex + ey * ey;
          if (near < (away[at] as number)) { away[at] = near; edge[at] = i; }
        }
      }
    }
  }
  for (let i = 0; i < away.length; i++) away[i] = ((inside[i] as number) >= 0.5 ? 1 : -1) * Math.sqrt(away[i] as number) / scale;
  return { away, edge };
}

export interface Offsets {
  /** Units to the line: above 0 on its right hand side (y down), below 0 on the left. `reach` where the line is far away. */
  readonly off: Float32Array;
  /** How far along the line the nearest spot is, 0 to 1. */
  readonly share: Float32Array;
  /** Pixels within reach. */
  readonly touched: readonly number[];
}

/** Signed distance to an open line and the place along it, for everything that follows a line: folds, wire, ink, ridges in tape. `round` also reaches past its ends. */
export function offsetsFrom(line: readonly Point[], view: View, reach: number, round = false): Offsets {
  const { width, height, scale } = view;
  const far = Math.fround(reach * scale);
  const off = new Float32Array(width * height).fill(far);
  const share = new Float32Array(width * height);
  const touched: number[] = [];
  const marks = [0];
  for (let i = 1; i < line.length; i++) marks.push((marks[i - 1] as number) + Math.hypot((line[i] as Point)[0] - (line[i - 1] as Point)[0], (line[i] as Point)[1] - (line[i - 1] as Point)[1]) * scale);
  const total = (marks[marks.length - 1] as number) || 1;
  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1] as Point, line[i] as Point];
    const [px, py] = [(from[0] - view.x) * scale - 0.5, (from[1] - view.y) * scale - 0.5];
    const [dx, dy] = [(to[0] - from[0]) * scale, (to[1] - from[1]) * scale];
    const long = Math.hypot(dx, dy);
    if (long === 0) continue;
    const [first, last] = [i === 1 && !round, i === line.length - 1 && !round];
    const right = Math.min(width - 1, Math.floor(Math.max(px, px + dx) + far));
    const bottom = Math.min(height - 1, Math.floor(Math.max(py, py + dy) + far));
    for (let y = Math.max(0, Math.ceil(Math.min(py, py + dy) - far)); y <= bottom; y++) for (let x = Math.max(0, Math.ceil(Math.min(px, px + dx) - far)); x <= right; x++) {
      const along = ((x - px) * dx + (y - py) * dy) / long;
      if ((first && along < 0) || (last && along > long)) continue;
      const spot = along < 0 ? 0 : along > long ? long : along;
      const [ex, ey] = [x - px - (dx * spot) / long, y - py - (dy * spot) / long];
      const away = Math.sqrt(ex * ex + ey * ey);
      const at = y * width + x;
      const held = off[at] as number;
      if (away >= Math.abs(held)) continue;
      if (held === far) touched.push(at);
      off[at] = ey * dx - ex * dy >= 0 ? away : -away;
      share[at] = ((marks[i - 1] as number) + spot) / total;
    }
  }
  for (const at of touched) off[at] = (off[at] as number) / scale;
  return { off, share, touched };
}

/** Three box blurs on the spot, close to a true soft lens. */
function blur(out: Float32Array, width: number, height: number, radius: number): void {
  const box = Math.max(1, Math.round((Math.sqrt(4 * radius * radius + 1) - 1) / 2));
  const line = new Float32Array(Math.max(width, height));
  for (let pass = 0; pass < 3; pass++) for (const across of [true, false]) {
    const [long, rows, step, jump] = across ? [width, height, 1, width] : [height, width, width, 1];
    for (let row = 0; row < rows; row++) {
      const start = row * jump;
      for (let i = 0; i < long; i++) line[i] = out[start + i * step] as number;
      let sum = 0;
      for (let i = 0; i <= Math.min(box, long - 1); i++) sum += line[i] as number;
      for (let i = 0; i < long; i++) {
        out[start + i * step] = sum / (box * 2 + 1);
        if (i + box + 1 < long) sum += line[i + box + 1] as number;
        if (i - box >= 0) sum -= line[i - box] as number;
      }
    }
  }
}

/** Soft copy of a plane. `radius` in pixels. Wide blurs run on a smaller copy, so they cost less than narrow ones. */
export function softened(plane: Float32Array, width: number, height: number, radius: number): Float32Array {
  if (radius < 0.4) return plane.slice();
  const cell = radius < 3 ? 1 : 2 ** Math.floor(Math.log2(radius / 1.5));
  if (cell === 1) { const out = plane.slice(); blur(out, width, height, radius); return out; }
  const across = Math.ceil(width / cell) + 1;
  const down = Math.ceil(height / cell) + 1;
  const small = new Float32Array(across * down);
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / cell) * across;
    for (let x = 0; x < width; x++) { const at = row + ((x / cell) | 0); small[at] = (small[at] as number) + (plane[y * width + x] as number); }
  }
  for (let i = 0; i < small.length; i++) small[i] = (small[i] as number) / (cell * cell);
  blur(small, across, down, radius / cell);
  const out = new Float32Array(width * height);
  const line = new Float32Array(across);
  for (let y = 0; y < height; y++) {
    const gy = Math.max(0, (y + 0.5) / cell - 0.5);
    const row = Math.floor(gy);
    const sy = gy - row;
    for (let x = 0; x < across; x++) line[x] = (small[row * across + x] as number) * (1 - sy) + (small[(row + 1) * across + x] as number) * sy;
    for (let x = 0; x < width; x++) {
      const gx = Math.max(0, (x + 0.5) / cell - 0.5);
      const col = gx | 0;
      const from = line[col] as number;
      out[y * width + x] = from + ((line[col + 1] as number) - from) * (gx - col);
    }
  }
  return out;
}
