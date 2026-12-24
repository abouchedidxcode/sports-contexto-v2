import { FAR, HALF, RIM } from "../print/table";
import type { Print } from "./darkroom";

/** A small grey picture, first row at the top. */
export interface Tile { readonly width: number; readonly height: number; readonly grey: Uint8Array }

/** A photo cut out of its print, with its two helper tiles. Left and bottom in world units on the card. */
export interface CutOut { readonly photo: Tile; readonly colour: Tile | null; readonly far: Tile; readonly left: number; readonly bottom: number }

const AIR = 2;
const blankTile = (width: number, height: number, grey = 0): Tile => ({ width, height, grey: new Uint8Array(width * height).fill(grey) });

/** Distance to the nearest marked pixel along every row and column in turn (Felzenszwalb and Huttenlocher), squared. */
function spread(marked: Float64Array, width: number, height: number): void {
  const run = (from: number, step: number, count: number): void => {
    const line = Float64Array.from({ length: count }, (_, i) => marked[from + i * step] ?? 0);
    const roots = new Int32Array(count);
    const edges = new Float64Array(count + 1);
    let last = 0;
    [edges[0], edges[1]] = [-Infinity, Infinity];
    const meet = (one: number, two: number): number => ((line[one] ?? 0) + one * one - (line[two] ?? 0) - two * two) / (2 * one - 2 * two);
    for (let i = 1; i < count; i++) {
      let at = meet(i, roots[last] ?? 0);
      while (at <= (edges[last] ?? 0)) { last--; at = meet(i, roots[last] ?? 0); }
      last++;
      roots[last] = i;
      [edges[last], edges[last + 1]] = [at, Infinity];
    }
    last = 0;
    for (let i = 0; i < count; i++) {
      while ((edges[last + 1] ?? Infinity) < i) last++;
      const root = roots[last] ?? 0;
      marked[from + i * step] = (i - root) ** 2 + (line[root] ?? 0);
    }
  };
  for (let x = 0; x < width; x++) run(x, width, height);
  for (let y = 0; y < height; y++) run(y * width, 1, width);
}

/** How far every spot around the figure is from its outline, for paper edges and soft shadows. */
function outline(cover: Tile, density: number): Tile {
  const pad = Math.ceil(FAR.margin * density) + 1;
  const [wide, high] = [cover.width + pad * 2, cover.height + pad * 2];
  const [outside, inside] = [new Float64Array(wide * high).fill(1e9), new Float64Array(wide * high)];
  for (let y = 0; y < cover.height; y++) for (let x = 0; x < cover.width; x++) {
    if ((cover.grey[y * cover.width + x] ?? 0) < 128) continue;
    const at = (y + pad) * wide + x + pad;
    [outside[at], inside[at]] = [0, 1e9];
  }
  spread(outside, wide, high);
  spread(inside, wide, high);
  const step = density / FAR.density;
  const made = blankTile(Math.ceil((cover.width + 2 * FAR.margin * density) / step), Math.ceil((cover.height + 2 * FAR.margin * density) / step));
  for (let y = 0; y < made.height; y++) for (let x = 0; x < made.width; x++) {
    const from = [Math.round((x + 0.5) * step - FAR.margin * density + pad - 0.5), Math.round((y + 0.5) * step - FAR.margin * density + pad - 0.5)] as const;
    const at = Math.min(high - 1, Math.max(0, from[1])) * wide + Math.min(wide - 1, Math.max(0, from[0]));
    const far = (Math.sqrt(outside[at] ?? 0) - Math.sqrt(inside[at] ?? 0)) / density;
    made.grey[y * made.width + x] = Math.round(Math.min(1, Math.max(0, 0.5 + (far / FAR.reach) * 0.5)) * 255);
  }
  return made;
}

/** What may be coloured, at half size. Empty pixels take the value of their neighbours, so edges stay clean. */
function colouring(print: Print, box: readonly [number, number, number, number], trim: boolean): Tile | null {
  const [left, top, width, height] = box;
  const made = blankTile(Math.ceil(width / HALF), Math.ceil(height / HALF), 128);
  const known = new Uint8Array(made.grey.length);
  let coloured = false;
  for (let y = 0; y < made.height; y++) for (let x = 0; x < made.width; x++) {
    let [sum, weight] = [0, 0];
    for (let j = 0; j < HALF; j++) for (let i = 0; i < HALF; i++) {
      const at = ((print.height - 1 - (top + y * HALF + j)) * print.width + left + x * HALF + i) * 4;
      const cover = print.photo[at + 1] ?? 0;
      const [skin, cloth] = [trim ? 0 : (print.stuff[at] ?? 0) / 255, Math.max((print.stuff[at + 1] ?? 0), (print.stuff[at + 3] ?? 0)) / 255];
      if (cover < 40) continue;
      sum += (0.5 + cloth * 0.5 - skin * 0.5) * cover;
      weight += cover;
    }
    if (weight === 0) continue;
    const at = y * made.width + x;
    made.grey[at] = Math.round((sum / weight) * 255);
    known[at] = 1;
    if (Math.abs((made.grey[at] ?? 128) - 128) > 30) coloured = true;
  }
  if (!coloured) return null;
  for (let round = 0; round < 3; round++) {
    const before = known.slice();
    for (let y = 0; y < made.height; y++) for (let x = 0; x < made.width; x++) {
      const at = y * made.width + x;
      if (before[at]) continue;
      let [sum, count] = [0, 0];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const [across, down] = [x + dx, y + dy];
        const near = down * made.width + across;
        if (across < 0 || down < 0 || across >= made.width || down >= made.height || !before[near]) continue;
        sum += made.grey[near] ?? 0;
        count++;
      }
      if (count) { made.grey[at] = Math.round(sum / count); known[at] = 1; }
    }
  }
  return made;
}

/** Trims a print to its figure. `unit` is world units in one scene unit, `trim` keeps only hats as colour. */
export function cutOut(print: Print, frame: readonly [number, number, number, number], density: number, unit: number, trim: boolean): CutOut {
  let [left, top, right, bottom] = [print.width, print.height, -1, -1];
  for (let y = 0; y < print.height; y++) for (let x = 0; x < print.width; x++) {
    if ((print.photo[((print.height - 1 - y) * print.width + x) * 4 + 1] ?? 0) < 8) continue;
    [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
  }
  if (right < 0) throw new Error("an empty picture");
  [left, top, right, bottom] = [Math.max(0, left - AIR), Math.max(0, top - AIR), Math.min(print.width - 1, right + AIR), Math.min(print.height - 1, bottom + AIR)];
  const [width, height] = [right - left + 1, bottom - top + 1];
  const [photo, cover] = [blankTile(width, height), blankTile(width, height)];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const from = ((print.height - 1 - (top + y)) * print.width + left + x) * 4;
    const [tone, share] = [(print.photo[from] ?? 0) / 255, (print.photo[from + 1] ?? 0) / 255];
    cover.grey[y * width + x] = print.photo[from + 1] ?? 0;
    photo.grey[y * width + x] = Math.round(share * (RIM + tone * (1 - RIM)) * 255);
  }
  return {
    photo, colour: colouring(print, [left, top, width, height], trim), far: outline(cover, density),
    left: frame[0] * unit + left / density, bottom: frame[1] * unit + (print.height - 1 - bottom) / density,
  };
}
