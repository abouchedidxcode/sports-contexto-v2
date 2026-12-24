import type { Point, CutShape } from "../contract/paper";
import type { Loft } from "./loft";

export interface Box {
  left: number;
  bottom: number;
  width: number;
  height: number;
}
export function boxFor(mesh: Loft, margin: number): Box {
  return {
    left: mesh.loX - margin,
    bottom: mesh.loY - margin,
    width: mesh.hiX - mesh.loX + 2 * margin,
    height: mesh.hiY - mesh.loY + 2 * margin,
  };
}

export function borderFor(stature: number): number {
  return 0.0189 * stature;
}

/** Walk every edge with the stock on the right. Marking the eastbound
 * edges means we find interior loops on the same scan as the outside. */
export class Scissors {
  private readonly mask = new Uint8Array(256 * 256);
  private readonly path: number[] = [];
  private readonly xs: number[] = [];
  private readonly ys: number[] = [];

  private smooth(w: number): void {
    const { path, xs, ys } = this;
    const n = path.length;
    // Short, symmetric low pass takes the grid out of the sawtooth.
    for (let i = 0; i < n; i++) {
      let x = 0,
        y = 0;
      for (let k = -3; k <= 3; k++) {
        const p = path[(i + n + k) % n]!;
        const weight = 4 - Math.abs(k);
        x += weight * (p % w);
        y += weight * Math.floor(p / w);
      }
      xs[i] = x / 16;
      ys[i] = y / 16;
    }
    xs[n] = xs[0]!;
    ys[n] = ys[0]!;
  }

  private snip(lo: number, hi: number, out: Point[], w: number, h: number): void {
    const { xs, ys } = this;
    const x = xs[lo]!,
      y = ys[lo]!,
      dx = xs[hi]! - x,
      dy = ys[hi]! - y;
    const norm = 1 / (dx * dx + dy * dy || 1);
    let worst = 0.47 + 0.23 * Math.sin(0.084 * x + 0.173 * y),
      split = -1;
    for (let i = lo + 1; i < hi; ++i) {
      const a = xs[i]! - x,
        b = ys[i]! - y;
      const t = Math.max(0, Math.min(1, (dx * a + dy * b) * norm));
      const d = (a - t * dx) ** 2 + (b - t * dy) ** 2;
      if (d > worst) {
        worst = d;
        split = i;
      }
    }
    if (split < 0) out.push([x / w, y / h]);
    else {
      this.snip(lo, split, out, w, h);
      this.snip(split, hi, out, w, h);
    }
  }

  cut(mesh: Loft, box: Box, border: number): CutShape {
    const { left, bottom, width, height } = box;
    const w = Math.min(255, Math.ceil((width * 3) / border)),
      h = Math.min(255, Math.ceil((height * 3) / border));
    const sx = w / width,
      sy = h / height;
    const { mask, path } = this;
    mask.fill(0, 0, w * h);
    const data = mesh.data;
    for (let j = 0; j < mesh.count * 9; j += 9) {
      const x = Math.floor((data[j]! - left) * sx);
      const y = Math.floor(h - (data[j + 1]! - bottom) * sy);
      mask[x + y * w] = 1;
    }
    for (let k = w * 4; k < w * (h - 4); k++) {
      if (mask[k] !== 1) continue;
      for (let b = -3; b <= 3; b++) {
        const span = Math.abs(b) === 3 ? 1 : Math.abs(b) === 2 ? 2 : 3;
        for (let i = k + b * w - span; i <= k + b * w + span; i++) if (!mask[i]) mask[i] = 2;
      }
    }
    const advance = [1, w, -1, -w],
      right = [0, -1, -w - 1, -w],
      leftCell = [-w, 0, -1, -w - 1];
    const outline: Point[] = [],
      holes: Point[][] = [];
    for (let start = w; start < w * (h - 1); start++) {
      if (!mask[start] || mask[start] === 3 || mask[start - w]) continue;
      let point = start,
        direction = 0,
        area = 0;
      path.length = 0;
      do {
        path.push(point);
        if (direction === 0) mask[point] = 3;
        if (direction === 1) area += point % w;
        if (direction === 3) area -= point % w;
        point += advance[direction]!;
        if (mask[point + leftCell[direction]!]) direction = (direction + 3) % 4;
        else if (!mask[point + right[direction]!]) direction = (direction + 1) % 4;
      } while ((point !== start || direction !== 0) && path.length < w * h);
      if (Math.abs(area) < 57 || path.length < 12) continue;
      this.smooth(w);
      if (area > 0) {
        if (!outline.length) this.snip(0, path.length, outline, w, h);
      } else {
        const hole: Point[] = [];
        this.snip(0, path.length, hole, w, h);
        if (hole.length > 2) holes.push(hole);
      }
    }
    return { aspect: width / height, outline, holes };
  }
}
