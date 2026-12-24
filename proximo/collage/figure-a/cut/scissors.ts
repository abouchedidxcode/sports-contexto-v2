import type { CutShape, Point } from "../../contract";
import type { Sticks } from "./shadow";

/** Fineness of the search, cells along the longer side. */
const CELLS = 104;

/**
 * Cuts around the figure the way a person does: an even cream border, corners where the scissors turn, straight snips between them, and a hole
 * where an arm or a pair of legs leaves enough room for the blades.
 */
export class Scissors {
  private field = new Float32Array(0);
  private seen = new Uint8Array(0);
  private wide = 0;
  private tall = 0;

  cut(sticks: Sticks, left: number, bottom: number, width: number, height: number, border: number, random: (index: number) => number): CutShape {
    const cell = Math.max(width, height) / CELLS;
    this.wide = Math.ceil(width / cell) + 1; this.tall = Math.ceil(height / cell) + 1;
    const size = this.wide * this.tall;
    if (this.field.length < size) { this.field = new Float32Array(size); this.seen = new Uint8Array(size * 2); }
    this.field.fill(1, 0, size); this.seen.fill(0, 0, size * 2);
    this.measure(sticks, left, bottom, cell, border);
    const loops = this.trace(border);
    const shape: { aspect: number; outline: readonly Point[]; holes?: (readonly Point[])[] } = { aspect: width / height, outline: [] };
    let best = 0; const holes: { area: number; points: readonly Point[] }[] = [];
    for (const loop of loops) {
      const area = areaOf(loop);
      const snipped = snip(loop, 0.014 / cell, 0.004 / cell, random);
      const points = snipped.map(([x, y]): Point => [Math.min(1, Math.max(0, (x * cell) / width)), Math.min(1, Math.max(0, 1 - (y * cell) / height))]);
      if (Math.abs(area) > Math.abs(best)) { if (shape.outline.length) holes.push({ area: best, points: shape.outline }); best = area; shape.outline = points; } else holes.push({ area, points });
    }
    const kept = holes.filter((hole) => Math.sign(hole.area) !== Math.sign(best) && Math.abs(hole.area) * cell * cell > 0.0045 && hole.points.length > 2);
    if (kept.length) shape.holes = kept.map((hole) => hole.points);
    return shape;
  }

  private measure(sticks: Sticks, left: number, bottom: number, cell: number, border: number): void {
    const { field, wide, tall } = this; const d = sticks.data;
    const far = border + cell * 2.5;
    for (let i = 0; i < sticks.count; i++) {
      const at = i * 6;
      const ax = d[at] as number - left; const ay = d[at + 1] as number - bottom; const ar = d[at + 2] as number;
      const bx = d[at + 3] as number - left; const by = d[at + 4] as number - bottom; const br = d[at + 5] as number;
      const vx = bx - ax; const vy = by - ay; const vv = Math.max(1e-9, vx * vx + vy * vy); const vr = br - ar;
      const x0 = Math.max(0, Math.floor((Math.min(ax - ar, bx - br) - far) / cell)); const x1 = Math.min(wide - 1, Math.ceil((Math.max(ax + ar, bx + br) + far) / cell));
      const y0 = Math.max(0, Math.floor((Math.min(ay - ar, by - br) - far) / cell)); const y1 = Math.min(tall - 1, Math.ceil((Math.max(ay + ar, by + br) + far) / cell));
      for (let y = y0; y <= y1; y++) {
        const py = y * cell - ay;
        for (let x = x0; x <= x1; x++) {
          const px = x * cell - ax;
          let t = (px * vx + py * vy) / vv; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = px - vx * t; const dy = py - vy * t;
          const away = Math.sqrt(dx * dx + dy * dy) - ar - vr * t;
          const spot = y * wide + x;
          if (away < (field[spot] as number)) field[spot] = away;
        }
      }
    }
    /* Never touch the edge of the picture. */
    for (let x = 0; x < wide; x++) { field[x] = Math.max(field[x] as number, border + cell * 0.2); field[(tall - 1) * wide + x] = Math.max(field[(tall - 1) * wide + x] as number, border + cell * 0.2); }
    for (let y = 0; y < tall; y++) { field[y * wide] = Math.max(field[y * wide] as number, border + cell * 0.2); field[y * wide + wide - 1] = Math.max(field[y * wide + wide - 1] as number, border + cell * 0.2); }
  }

  /** Walks along the border line, cell by cell. Points are in cells. */
  private trace(level: number): Point[][] {
    const { field, seen, wide, tall } = this;
    const loops: Point[][] = [];
    const inside = (x: number, y: number): boolean => (field[y * wide + x] as number) < level;
    /** Crossing on the horizontal (0) or vertical (1) edge that starts at x, y. */
    const cross = (x: number, y: number, up: number): Point => {
      const a = field[y * wide + x] as number; const b = field[(y + up) * wide + x + 1 - up] as number;
      const t = Math.min(0.98, Math.max(0.02, (level - a) / (b - a || 1e-9)));
      return up ? [x, y + t] : [x + t, y];
    };
    for (let y = 0; y < tall - 1; y++) {
      for (let x = 0; x < wide - 1; x++) {
        if (inside(x, y) === inside(x + 1, y) || seen[(y * wide + x) * 2]) continue;
        const loop: Point[] = [];
        /* Direction of travel: the inside stays on the left hand. */
        let cx = x; let cy = y; let edge = 0; let ex = x; let ey = y;
        let heading = inside(x, y) ? 1 : 3;
        if (heading === 3) cy = y - 1;
        for (let guard = 0; guard < 6000; guard++) {
          const mark = (ey * wide + ex) * 2 + edge;
          if (seen[mark]) break;
          seen[mark] = 1;
          loop.push(cross(ex, ey, edge));
          if (cx < 0 || cy < 0 || cx >= wide - 1 || cy >= tall - 1) break;
          /* Which side of this cell does the line leave through? Try left, ahead, right. */
          let moved = false;
          for (const turn of [1, 0, 3]) {
            const way = (heading + turn) % 4;
            const [sx, sy, sEdge] = way === 0 ? [cx + 1, cy, 1] : way === 1 ? [cx, cy + 1, 0] : way === 2 ? [cx, cy, 1] : [cx, cy, 0];
            const a = inside(sx as number, sy as number); const b = sEdge ? inside(sx as number, (sy as number) + 1) : inside((sx as number) + 1, sy as number);
            if (a === b) continue;
            ex = sx as number; ey = sy as number; edge = sEdge as number; heading = way;
            if (way === 0) cx++; else if (way === 1) cy++; else if (way === 2) cx--; else cy--;
            moved = true;
            break;
          }
          if (!moved) break;
        }
        if (loop.length > 8) loops.push(loop);
      }
    }
    return loops;
  }
}

function areaOf(loop: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < loop.length; i++) { const a = loop[i] as Point; const b = loop[(i + 1) % loop.length] as Point; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}

/** Straight snips: keeps the corners that matter and lets the hand slip a little. */
function snip(loop: readonly Point[], tolerance: number, slip: number, random: (index: number) => number): Point[] {
  const keep = new Uint8Array(loop.length);
  let far = 0; let farthest = 0;
  const start = loop[0] as Point;
  loop.forEach((point, i) => { const away = Math.hypot(point[0] - start[0], point[1] - start[1]); if (away > farthest) { farthest = away; far = i; } });
  keep[0] = 1; keep[far] = 1;
  const stack: [number, number][] = [[0, far], [far, loop.length]];
  while (stack.length) {
    const [from, to] = stack.pop() as [number, number];
    const a = loop[from] as Point; const b = loop[to % loop.length] as Point;
    const vx = b[0] - a[0]; const vy = b[1] - a[1]; const size = Math.hypot(vx, vy) || 1e-9;
    let worst = 0; let at = -1;
    for (let i = from + 1; i < to; i++) {
      const point = loop[i] as Point;
      const away = Math.abs((point[0] - a[0]) * vy - (point[1] - a[1]) * vx) / size;
      if (away > worst) { worst = away; at = i; }
    }
    if (worst > tolerance && at > 0) { keep[at] = 1; stack.push([from, at], [at, to]); }
  }
  const out: Point[] = [];
  loop.forEach((point, i) => { if (keep[i]) out.push([point[0] + (random(i) - 0.5) * slip * 2, point[1] + (random(i + 977) - 0.5) * slip * 2]); });
  return out;
}
