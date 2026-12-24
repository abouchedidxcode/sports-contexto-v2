import type { Tile } from "./cut";

export interface Place { readonly x: number; readonly y: number }
interface Box { readonly x: number; readonly y: number; readonly width: number; readonly height: number }

/** Empty pixels between two tiles, so the smaller copies of the sheet do not mix neighbours. */
const GAP = 2;
const ENDLESS = 1e6;

const apart = (one: Box, two: Box): boolean => one.x >= two.x + two.width || one.x + one.width <= two.x || one.y >= two.y + two.height || one.y + one.height <= two.y;
const within = (one: Box, two: Box): boolean => one.x >= two.x && one.y >= two.y && one.x + one.width <= two.x + two.width && one.y + one.height <= two.y + two.height;

/** What is left of an empty box when something is laid into it: up to four boxes that overlap each other. */
function around(empty: Box, taken: Box): Box[] {
  if (apart(empty, taken)) return [empty];
  const [right, bottom] = [empty.x + empty.width, empty.y + empty.height];
  const [takenRight, takenBottom] = [taken.x + taken.width, taken.y + taken.height];
  return [
    { ...empty, width: taken.x - empty.x }, { ...empty, x: takenRight, width: right - takenRight },
    { ...empty, height: taken.y - empty.y }, { ...empty, y: takenBottom, height: bottom - takenBottom },
  ].filter((box) => box.width > 0 && box.height > 0);
}

/** Lays tiles on a sheet of one width, tall ones first, each as high up as it fits. Every hole that is left stays open for a later, smaller tile. */
export function shelve(tiles: readonly Tile[], width: number): { places: Map<Tile, Place>; height: number } {
  const order = tiles.map((tile, i) => ({ tile, i })).sort((one, two) => two.tile.height - one.tile.height || two.tile.width - one.tile.width || one.i - two.i);
  let empty: Box[] = [{ x: GAP, y: GAP, width: width - GAP, height: ENDLESS }];
  const places = new Map<Tile, Place>();
  let height = 0;
  for (const { tile } of order) {
    const [wide, high] = [tile.width + GAP, tile.height + GAP];
    let best: Box | null = null;
    for (const box of empty) if (box.width >= wide && box.height >= high && (!best || box.y < best.y || (box.y === best.y && box.x < best.x))) best = box;
    if (!best) throw new Error("a tile is wider than the sheet");
    const taken: Box = { x: best.x, y: best.y, width: wide, height: high };
    places.set(tile, { x: taken.x, y: taken.y });
    height = Math.max(height, taken.y + high);
    const left = empty.flatMap((box) => around(box, taken));
    empty = left.filter((box, i) => !left.some((other, j) => i !== j && within(box, other) && (j < i || !within(other, box))));
  }
  return { places, height };
}
