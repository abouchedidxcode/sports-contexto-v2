/** Ways to look at a baked plane. All of them repeat for ever and return 0 to 1. */

const wrap = (at: number, size: number): number => ((at % size) + size) % size;

/** Between four pixels. Good for looking at a tile near its own size. */
export function read(plane: Uint8Array, size: number, rows: number, x: number, y: number): number {
  const [fx, fy] = [Math.floor(x), Math.floor(y)];
  const [sx, sy] = [x - fx, y - fy];
  const left = wrap(fx, size);
  const top = wrap(fy, rows);
  const right = left + 1 === size ? 0 : left + 1;
  const below = (top + 1 === rows ? 0 : top + 1) * size;
  const above = top * size;
  const high = (plane[above + left] as number) * (1 - sx) + (plane[above + right] as number) * sx;
  const low = (plane[below + left] as number) * (1 - sx) + (plane[below + right] as number) * sx;
  return (high * (1 - sy) + low * sy) / 255;
}

/** Between nine pixels, rounded. For looking at a plane much enlarged, where `read` would show its squares. */
export function soft(plane: Uint8Array, size: number, rows: number, x: number, y: number): number {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  const [tx, ty] = [x - cx, y - cy];
  const across = [0.5 * (0.5 - tx) * (0.5 - tx), 0.75 - tx * tx, 0.5 * (0.5 + tx) * (0.5 + tx)];
  const down = [0.5 * (0.5 - ty) * (0.5 - ty), 0.75 - ty * ty, 0.5 * (0.5 + ty) * (0.5 + ty)];
  let sum = 0;
  for (let j = 0; j < 3; j++) {
    const row = wrap(cy + j - 1, rows) * size;
    let line = 0;
    for (let i = 0; i < 3; i++) line += (plane[row + wrap(cx + i - 1, size)] as number) * (across[i] as number);
    sum += line * (down[j] as number);
  }
  return sum / 255;
}

/** A slow function worked out on a coarse grid and read in between, so it costs next to nothing per pixel. */
export function coarse(width: number, height: number, step: number, make: (x: number, y: number) => number): (x: number, y: number) => number {
  const across = Math.ceil(width / step) + 2;
  const down = Math.ceil(height / step) + 2;
  const grid = new Float32Array(across * down);
  for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) grid[y * across + x] = make(x * step, y * step);
  return (x, y) => {
    const [gx, gy] = [x / step, y / step];
    const [fx, fy] = [Math.floor(gx), Math.floor(gy)];
    const [sx, sy] = [gx - fx, gy - fy];
    const at = fy * across + fx;
    const high = (grid[at] as number) * (1 - sx) + (grid[at + 1] as number) * sx;
    const low = (grid[at + across] as number) * (1 - sx) + (grid[at + across + 1] as number) * sx;
    return high * (1 - sy) + low * sy;
  };
}
