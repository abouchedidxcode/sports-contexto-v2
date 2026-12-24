import type { Point } from "@/collage/contract";

/** Cut around a white shape on black with scissors: a border of `border` dots, few and straight snips. For this lab only. */
export function traceCut(mask: Uint8ClampedArray, width: number, height: number, border: number): Point[] {
  const step = 4;
  const [columns, rows] = [Math.ceil(width / step) + 2, Math.ceil(height / step) + 2];
  const inside = new Uint8Array(columns * rows);
  const reach = Math.ceil(border / step);
  for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
    if ((mask[(y * width + x) * 4] ?? 0) < 128) continue;
    const [cx, cy] = [Math.floor(x / step) + 1, Math.floor(y / step) + 1];
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      if (i * i + j * j > reach * reach) continue;
      const [tx, ty] = [cx + i, cy + j];
      if (tx > 0 && ty > 0 && tx < columns - 1 && ty < rows - 1) inside[ty * columns + tx] = 1;
    }
  }
  const has = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < columns && y < rows && inside[y * columns + x] === 1;
  let start: [number, number] = [0, 0];
  search: for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) if (has(x, y)) { start = [x, y]; break search; }
  /* Walk along the outside of the cells, always keeping the paper on the right. */
  const loop: [number, number][] = [];
  let [x, y, dx, dy] = [start[0], start[1], 1, 0];
  for (let guard = 0; guard < 20_000; guard++) {
    loop.push([x, y]);
    [x, y] = [x + dx, y + dy];
    if (x === start[0] && y === start[1]) break;
    const cell = (sx: number, sy: number): boolean => has(x + (sx < 0 ? -1 : 0), y + (sy < 0 ? -1 : 0));
    const [rightCell, leftCell] = dx > 0 ? [cell(1, 1), cell(1, -1)] : dx < 0 ? [cell(-1, -1), cell(-1, 1)] : dy > 0 ? [cell(-1, 1), cell(1, 1)] : [cell(1, -1), cell(-1, -1)];
    if (leftCell) [dx, dy] = [dy, -dx];
    else if (!rightCell) [dx, dy] = [-dy, dx];
  }
  const kept = simplify(loop.map(([px, py]): Point => [((px - 1) * step) / width, ((py - 1) * step) / height]), 0.0075, width / height);
  return kept;
}

/** Keep only the corners that matter. */
function simplify(points: Point[], slack: number, aspect: number): Point[] {
  const keep = new Uint8Array(points.length);
  const far = points.reduce((best, p, i) => { const [a, b] = [points[0] as Point, points[best] as Point]; return Math.hypot(p[0] - a[0], p[1] - a[1]) > Math.hypot(b[0] - a[0], b[1] - a[1]) ? i : best; }, 0);
  const walk = (from: number, to: number): void => {
    const [a, b] = [points[from] as Point, points[to % points.length] as Point];
    let [worst, at] = [slack, -1];
    const [dx, dy] = [(b[0] - a[0]) * aspect, b[1] - a[1]];
    const long = Math.hypot(dx, dy) || 1e-9;
    for (let i = from + 1; i < to; i++) {
      const p = points[i] as Point;
      const off = Math.abs((p[0] - a[0]) * aspect * dy - (p[1] - a[1]) * dx) / long;
      if (off > worst) [worst, at] = [off, i];
    }
    if (at > 0) { walk(from, at); keep[at] = 1; walk(at, to); }
  };
  keep[0] = 1; keep[far] = 1;
  walk(0, far); walk(far, points.length);
  return points.filter((_, i) => keep[i]);
}
