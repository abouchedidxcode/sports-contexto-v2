import type { CutShape, Point } from "../contract";
import type { Cones } from "./cones";

/** Scissors: a coarse map of the distance to the body, its outline at the border, and long straight snips instead of a smooth curve. */

const ROWS = 84;
const COLUMNS = 128;
const far = new Float32Array((ROWS + 1) * (COLUMNS + 1));
const next = new Int32Array((ROWS + 1) * (COLUMNS + 1) * 2);
const seen = new Uint8Array(next.length);

export interface Box { left: number; bottom: number; width: number; height: number }

export function boxOf(cones: Cones, margin: number): Box {
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const ends of [cones.from, cones.to]) for (let i = 0; i < cones.count * 4; i += 4) {
    const [x, y, r] = [ends[i] as number, ends[i + 1] as number, ends[i + 3] as number];
    left = Math.min(left, x - r); right = Math.max(right, x + r); bottom = Math.min(bottom, y - r); top = Math.max(top, y + r);
  }
  return { left: left - margin, bottom: bottom - margin, width: right - left + margin * 2, height: top - bottom + margin * 2 };
}

/** Outline and holes of everything closer than `border` to a cone. */
export function snip(cones: Cones, box: Box, border: number): CutShape {
  const cell = Math.max(box.height / ROWS, box.width / COLUMNS);
  const [columns, rows] = [Math.ceil(box.width / cell), Math.ceil(box.height / cell)];
  const stride = columns + 1;
  far.fill(1, 0, stride * (rows + 1));
  for (let i = 0; i < cones.count; i++) {
    const o = i * 4;
    const [ax, ay, ar] = [cones.from[o] as number, cones.from[o + 1] as number, cones.from[o + 3] as number];
    const [bx, by, br] = [(cones.to[o] as number) - ax, (cones.to[o + 1] as number) - ay, (cones.to[o + 3] as number) - ar];
    const wide = Math.max(ar, ar + br) + border + cell;
    const [x0, x1] = [Math.max(0, Math.floor((Math.min(ax, ax + bx) - wide - box.left) / cell)), Math.min(columns, Math.ceil((Math.max(ax, ax + bx) + wide - box.left) / cell))];
    const [y0, y1] = [Math.max(0, Math.floor((Math.min(ay, ay + by) - wide - box.bottom) / cell)), Math.min(rows, Math.ceil((Math.max(ay, ay + by) + wide - box.bottom) / cell))];
    const over = 1 / Math.max(1e-9, bx * bx + by * by);
    for (let row = y0; row <= y1; row++) for (let column = x0; column <= x1; column++) {
      const [px, py] = [box.left + column * cell - ax, box.bottom + row * cell - ay];
      const t = Math.min(1, Math.max(0, (px * bx + py * by) * over));
      const gap = Math.hypot(px - bx * t, py - by * t) - ar - br * t - border;
      const at = row * stride + column;
      if (gap < (far[at] as number)) far[at] = gap;
    }
  }
  const loops = trace(columns, rows, stride);
  const share = (loop: number[]): Point[] => {
    const points: Point[] = [];
    for (let i = 0; i < loop.length; i += 2) points.push([((loop[i] as number) * cell) / box.width, 1 - ((loop[i + 1] as number) * cell) / box.height]);
    return points;
  };
  loops.sort((one, two) => Math.abs(area(two)) - Math.abs(area(one)));
  const outline = loops[0] ?? [0, 0, 1, 0, 1, 1];
  const sign = Math.sign(area(outline));
  const holes = loops.slice(1).filter((loop) => Math.sign(area(loop)) === -sign && Math.abs(area(loop)) * cell * cell > border * border * 1.6).slice(0, 5);
  const tolerance = (border * 0.16) / cell;
  const shape: CutShape = { aspect: box.width / box.height, outline: share(simple(outline, tolerance)) };
  return holes.length ? { ...shape, holes: holes.map((loop) => share(simple(loop, tolerance))) } : shape;
}

/** Marching squares. Edges are numbered, every cell says which edge follows which, then the loops are walked. */
function trace(columns: number, rows: number, stride: number): number[][] {
  const across = (column: number, row: number): number => (row * stride + column) * 2;
  const total = stride * (rows + 1) * 2;
  next.fill(-1, 0, total);
  seen.fill(0, 0, total);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const at = row * stride + column;
    const [a, b, c, d] = [(far[at] as number) < 0, (far[at + 1] as number) < 0, (far[at + stride + 1] as number) < 0, (far[at + stride] as number) < 0];
    const kind = (a ? 1 : 0) + (b ? 2 : 0) + (c ? 4 : 0) + (d ? 8 : 0);
    if (kind === 0 || kind === 15) continue;
    const [low, right, high, left] = [across(column, row), across(column + 1, row) + 1, across(column, row + 1), across(column, row) + 1];
    const link = (one: number, two: number): void => { next[one] = two; };
    switch (kind) {
      case 1: link(low, left); break;
      case 2: link(right, low); break;
      case 3: link(right, left); break;
      case 4: link(high, right); break;
      case 5: link(low, right); link(high, left); break;
      case 6: link(high, low); break;
      case 7: link(high, left); break;
      case 8: link(left, high); break;
      case 9: link(low, high); break;
      case 10: link(left, low); link(right, high); break;
      case 11: link(right, high); break;
      case 12: link(left, right); break;
      case 13: link(low, right); break;
      default: link(left, low); break;
    }
  }
  const loops: number[][] = [];
  for (let start = 0; start < total; start++) {
    if (next[start] === -1 || seen[start]) continue;
    const loop: number[] = [];
    let edge = start;
    while (edge >= 0 && !seen[edge]) {
      seen[edge] = 1;
      const node = edge >> 1;
      const other = edge & 1 ? node + stride : node + 1;
      const [one, two] = [far[node] as number, far[other] as number];
      const t = one === two ? 0.5 : one / (one - two);
      const [column, row] = [node % stride, Math.floor(node / stride)];
      loop.push(edge & 1 ? column : column + t, edge & 1 ? row + t : row);
      edge = next[edge] as number;
    }
    if (loop.length >= 8) loops.push(loop);
  }
  return loops;
}

function area(loop: number[]): number {
  let sum = 0;
  for (let i = 0, j = loop.length - 2; i < loop.length; j = i, i += 2) sum += (loop[j] as number) * (loop[i + 1] as number) - (loop[i] as number) * (loop[j + 1] as number);
  return sum / 2;
}

/** Keeps only the corners a pair of scissors would make. */
function simple(loop: number[], tolerance: number): number[] {
  const count = loop.length / 2;
  const half = Math.floor(count / 2);
  const keep = new Uint8Array(count + 1);
  keep[0] = keep[half] = keep[count] = 1;
  const x = (i: number): number => loop[(i % count) * 2] as number;
  const y = (i: number): number => loop[(i % count) * 2 + 1] as number;
  const split = (from: number, to: number): void => {
    const [dx, dy] = [x(to) - x(from), y(to) - y(from)];
    const long = Math.hypot(dx, dy) || 1;
    let [worst, at] = [tolerance, -1];
    for (let i = from + 1; i < to; i++) { const off = Math.abs((x(i) - x(from)) * dy - (y(i) - y(from)) * dx) / long; if (off > worst) { worst = off; at = i; } }
    if (at < 0) return;
    keep[at] = 1;
    split(from, at);
    split(at, to);
  };
  split(0, half);
  split(half, count);
  const out: number[] = [];
  for (let i = 0; i < count; i++) if (keep[i]) out.push(x(i), y(i));
  return out;
}
