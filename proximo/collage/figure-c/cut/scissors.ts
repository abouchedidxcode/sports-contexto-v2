import type { CutShape, Point, Vec3 } from "../../contract";
import { smooth } from "../solid/vector";
import { Field } from "./field";

/**
 * The scissors: a coarse map of how far every place is from the drawing, and a line around it that keeps its distance and is cut in snips. Outside the
 * paper stays wide. Between the legs and under an arm the blades go in and cut close, unless the gap is too narrow for them.
 */
export interface Blob { x0: number; y0: number; x1: number; y1: number; r0: number; r1: number }
export interface CutOut { shape: CutShape; left: number; bottom: number; width: number; height: number }

const CELL = 0.024;
const MOST = 200;
const FAR = 9;
/** Half the width of a gap the scissors still go into. */
const BLADE = 0.05;
/** A place is inside a gap when a disc of this radius cannot get there from outside. */
const OUTSIDE = 0.3;
/** Paper left inside a gap, as a share of the border. */
const CLOSE = 0.24;
const grid = (): Field => new Field(new Float32Array(MOST * MOST));

export class Scissors {
  private readonly away = grid();
  private readonly room = grid();
  private readonly filled = grid();
  private readonly air = grid();
  private readonly blobs: Blob[] = [];

  clear(): void { this.blobs.length = 0; }
  /** A round stroke of the figure in the picture plane. */
  add(from: Vec3, to: Vec3, start: number, end: number): void {
    this.blobs.push({ x0: from[0], y0: from[1], x1: to[0], y1: to[1], r0: start, r1: end });
  }

  /** `border` metres of paper around everything, snips that stray at most `slack` from the true line. */
  cut(border: number, slack: number): CutOut {
    const { blobs, away: near, room: slot, filled, air } = this;
    const map = near.values;
    let [left, bottom, right, top] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { x0, y0, x1, y1, r0, r1 } of blobs) {
      left = Math.min(left, x0 - r0, x1 - r1); right = Math.max(right, x0 + r0, x1 + r1);
      bottom = Math.min(bottom, y0 - r0, y1 - r1); top = Math.max(top, y0 + r0, y1 + r1);
    }
    const room = border + CELL * 2;
    left -= room; bottom -= room; right += room; top += room;
    const cell = Math.max(CELL, (right - left) / (MOST - 2), (top - bottom) / (MOST - 2));
    const wide = Math.ceil((right - left) / cell) + 1;
    const high = Math.ceil((top - bottom) / cell) + 1;
    map.fill(FAR, 0, wide * high);
    near.wide = wide; near.high = high; near.cell = cell;
    const reach = border + cell * 1.6;
    for (const { x0, y0, x1, y1, r0, r1 } of blobs) {
      const edge = Math.max(r0, r1) + reach;
      const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - edge - left) / cell)), i1 = Math.min(wide - 1, Math.ceil((Math.max(x0, x1) + edge - left) / cell));
      const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - edge - bottom) / cell)), j1 = Math.min(high - 1, Math.ceil((Math.max(y0, y1) + edge - bottom) / cell));
      const dx = x1 - x0, dy = y1 - y0;
      const scale = 1 / Math.max(1e-9, dx * dx + dy * dy);
      for (let j = j0; j <= j1; j++) {
        const py = bottom + j * cell - y0;
        for (let i = i0; i <= i1; i++) {
          const px = left + i * cell - x0;
          const share = Math.min(1, Math.max(0, (px * dx + py * dy) * scale));
          const ex = px - dx * share, ey = py - dy * share;
          const away = Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * share;
          const at = j * wide + i;
          if (away < (map[at] as number)) map[at] = away;
        }
      }
    }
    near.spread();
    slot.awayFrom(near, BLADE);
    filled.awayFrom(slot, BLADE);
    air.awayFrom(filled, OUTSIDE, true);
    /* From here on `map` holds how far a place is outside the cut, and `slot` how wide the paper is there. */
    for (let at = 0; at < wide * high; at++) {
      const beside = filled.values[at] as number;
      const inside = smooth(0.012, 0.075, beside + (air.values[at] as number) - OUTSIDE);
      const paper = border * (1 - (1 - CLOSE) * inside);
      slot.values[at] = paper;
      map[at] = beside - paper;
    }
    const loops = trace(map, wide, high).map((loop) => snip(loop, ([x, y]) => (slack / cell) * ((slot.values[Math.round(y) * wide + Math.round(x)] as number) / border))).filter((loop) => loop.length > 3);
    loops.sort((one, two) => Math.abs(area(two)) - Math.abs(area(one)));
    const width = (wide - 1) * cell, height = (high - 1) * cell;
    const place = ([x, y]: Point): Point => [x / (wide - 1), 1 - y / (high - 1)];
    const [outline = [], ...rest] = loops;
    /* Small holes stay paper, nobody cuts those out. */
    const holes = rest.filter((loop) => Math.abs(area(loop)) * cell * cell > 0.008).map((loop) => loop.map(place));
    return { shape: { aspect: width / height, outline: outline.map(place), holes }, left, bottom, width, height };
  }
}

const area = (loop: readonly Point[]): number => {
  let sum = 0;
  for (let i = 0; i < loop.length; i++) { const [ax, ay] = loop[i] as Point; const [bx, by] = loop[(i + 1) % loop.length] as Point; sum += ax * by - bx * ay; }
  return sum / 2;
};

/** Closed lines at height 0 of the map, in cells. */
function trace(map: Float32Array, wide: number, high: number): Point[][] {
  const next = new Map<number, number>();
  const places = new Map<number, Point>();
  const value = (i: number, j: number): number => map[j * wide + i] as number;
  /* An edge of the grid is known by its lower left corner and its direction. */
  const across = (i: number, j: number): number => { const id = (j * wide + i) * 2; if (!places.has(id)) { const a = value(i, j), b = value(i + 1, j); places.set(id, [i + a / (a - b), j]); } return id; };
  const upward = (i: number, j: number): number => { const id = (j * wide + i) * 2 + 1; if (!places.has(id)) { const a = value(i, j), b = value(i, j + 1); places.set(id, [i, j + a / (a - b)]); } return id; };
  for (let j = 0; j < high - 1; j++) for (let i = 0; i < wide - 1; i++) {
    const a = value(i, j) < 0, b = value(i + 1, j) < 0, c = value(i + 1, j + 1) < 0, d = value(i, j + 1) < 0;
    const kind = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
    if (kind === 0 || kind === 15) continue;
    const link = (from: number, to: number): void => { next.set(from, to); };
    const low = (): number => across(i, j), up = (): number => across(i, j + 1), west = (): number => upward(i, j), east = (): number => upward(i + 1, j);
    switch (kind) {
      case 1: link(low(), west()); break; case 2: link(east(), low()); break; case 3: link(east(), west()); break; case 4: link(up(), east()); break;
      case 5: link(low(), east()); link(up(), west()); break; case 6: link(up(), low()); break; case 7: link(up(), west()); break; case 8: link(west(), up()); break;
      case 9: link(low(), up()); break; case 10: link(west(), low()); link(east(), up()); break; case 11: link(east(), up()); break; case 12: link(west(), east()); break;
      case 13: link(low(), east()); break; default: link(west(), low()); break;
    }
  }
  const loops: Point[][] = [];
  while (next.size > 0) {
    const [first] = next.keys();
    const loop: Point[] = [];
    let id = first as number;
    for (let guard = next.size + 1; guard > 0; guard--) {
      const to = next.get(id);
      if (to === undefined) break;
      next.delete(id);
      loop.push(places.get(id) as Point);
      id = to;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}

/** Straight snips: as few corners as keep the line within the slack of each place. */
function snip(loop: readonly Point[], slack: (at: Point) => number): Point[] {
  let far = 0, most = -1;
  const [sx, sy] = loop[0] as Point;
  loop.forEach(([x, y], index) => { const away = (x - sx) ** 2 + (y - sy) ** 2; if (away > most) { most = away; far = index; } });
  const keep = new Set<number>([0, far]);
  const open = [...loop, loop[0] as Point];
  const split = (from: number, to: number): void => {
    const [ax, ay] = open[from] as Point;
    const [bx, by] = open[to] as Point;
    const dx = bx - ax, dy = by - ay;
    const long = Math.hypot(dx, dy) || 1;
    let worst = 1, at = -1;
    for (let i = from + 1; i < to; i++) {
      const place = open[i] as Point;
      const stray = Math.abs((place[0] - ax) * dy - (place[1] - ay) * dx) / long / slack(place);
      if (stray > worst) { worst = stray; at = i; }
    }
    if (at > 0) { keep.add(at); split(from, at); split(at, to); }
  };
  split(0, far);
  split(far, open.length - 1);
  return [...keep].sort((one, two) => one - two).map((index) => loop[index] as Point);
}
