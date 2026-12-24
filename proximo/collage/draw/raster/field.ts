/** Exact distances on a grid of pixels, and the line where a distance is reached. For borders round any drawing, however complicated. */
import type { Point } from "../geometry";
import type { View } from "./plane";

const FAR = 1e12;

/** One line of squared distances (Felzenszwalb and Huttenlocher). */
function sweep(line: Float64Array, count: number, out: Float64Array, seat: Int32Array, edge: Float64Array): void {
  let top = 0;
  seat[0] = 0;
  edge[0] = -FAR;
  edge[1] = FAR;
  for (let i = 1; i < count; i++) {
    let cross = 0;
    for (;;) {
      const held = seat[top] as number;
      cross = ((line[i] as number) + i * i - (line[held] as number) - held * held) / (2 * (i - held));
      if (cross > (edge[top] as number) || top === 0) break;
      top--;
    }
    if (cross <= (edge[top] as number)) cross = edge[top] as number;
    top++;
    seat[top] = i;
    edge[top] = cross;
    edge[top + 1] = FAR;
  }
  for (let i = 0, k = 0; i < count; i++) {
    while ((edge[k + 1] as number) < i) k++;
    const held = seat[k] as number;
    out[i] = (i - held) * (i - held) + (line[held] as number);
  }
}

/** Pixels from every pixel outside `cover` to the shape in it, 0 inside. Half-covered pixels count for what they are. */
export function distanceField(cover: Float32Array, width: number, height: number): Float32Array {
  const plane = new Float64Array(width * height);
  for (let i = 0; i < plane.length; i++) {
    const share = cover[i] as number;
    plane[i] = share >= 0.999 ? 0 : share > 0.02 ? (0.5 - Math.min(0.5, share)) ** 2 : FAR;
  }
  const longest = Math.max(width, height);
  const [line, out, edge, seat] = [new Float64Array(longest), new Float64Array(longest), new Float64Array(longest + 1), new Int32Array(longest)];
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) line[y] = plane[y * width + x] as number;
    sweep(line, height, out, seat, edge);
    for (let y = 0; y < height; y++) plane[y * width + x] = out[y] as number;
  }
  const result = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) line[x] = plane[y * width + x] as number;
    sweep(line, width, out, seat, edge);
    for (let x = 0; x < width; x++) result[y * width + x] = Math.sqrt(out[x] as number);
  }
  return result;
}

/** Closed lines where `plane` crosses `level`, in the units of the view. What is below the level lies inside, the outer lines run clockwise (y down). */
export function levelLines(plane: Float32Array, view: View, level: number): Point[][] {
  const { width, height, scale } = view;
  const next = new Map<number, { to: number; at: Point }>();
  const read = (x: number, y: number): number => (x < 0 || y < 0 || x >= width || y >= height ? level + 1 : (plane[y * width + x] as number) - level);
  // Every crossing sits on an edge of the grid: even keys run across, odd ones down.
  const across = (x: number, y: number): number => ((y + 1) * (width + 2) + x + 1) * 2;
  const down = (x: number, y: number): number => across(x, y) + 1;
  const spot = (x: number, y: number): Point => [view.x + (x + 0.5) / scale, view.y + (y + 0.5) / scale];
  for (let y = -1; y < height; y++) for (let x = -1; x < width; x++) {
    const [a, b, c, d] = [read(x, y), read(x + 1, y), read(x + 1, y + 1), read(x, y + 1)];
    const kind = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
    if (kind === 0 || kind === 15) continue;
    const top = { key: across(x, y), at: (): Point => spot(x + a / (a - b), y) };
    const right = { key: down(x + 1, y), at: (): Point => spot(x + 1, y + b / (b - c)) };
    const bottom = { key: across(x, y + 1), at: (): Point => spot(x + d / (d - c), y + 1) };
    const left = { key: down(x, y), at: (): Point => spot(x, y + a / (a - d)) };
    const join = (from: typeof top, to: typeof top): void => { next.set(from.key, { to: to.key, at: from.at() }); };
    // The inside lies to the right of the way.
    switch (kind) {
      case 1: join(top, left); break;
      case 2: join(right, top); break;
      case 3: join(right, left); break;
      case 4: join(bottom, right); break;
      case 5: join(top, right); join(bottom, left); break;
      case 6: join(bottom, top); break;
      case 7: join(bottom, left); break;
      case 8: join(left, bottom); break;
      case 9: join(top, bottom); break;
      case 10: join(right, bottom); join(left, top); break;
      case 11: join(right, bottom); break;
      case 12: join(left, right); break;
      case 13: join(top, right); break;
      default: join(left, top);
    }
  }
  const lines: Point[][] = [];
  while (next.size > 0) {
    const [start] = next.keys();
    const line: Point[] = [];
    let key = start as number;
    for (let step = next.get(key); step; step = next.get(key)) { line.push(step.at); next.delete(key); key = step.to; }
    if (line.length > 2) lines.push(line);
  }
  return lines;
}
