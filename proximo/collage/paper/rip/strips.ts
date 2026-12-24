import type { CutShape, Point } from "../../contract/paper";
import { cutSheet } from "../cut/cutter";
import { keepBeyond, splitAlong, STRIDE, TriangleList } from "../cut/split";
import type { Crack, Sector } from "./cracks";

/** One sheet of black paper: the body, the head or anything else that comes off in the same rip. */
export interface Sheet { shape: CutShape; height: number; origin: Point; at: Point; depth: number; /** Lean on its origin, radians. */ turn?: number }

/** A connected scrap of the sheet between two cracks. It bends, tears loose and flies as one. */
export interface Strip {
  /** Its vertices in the shared arrays. */
  start: number;
  end: number;
  /** Direction it tears in, away from the start of the rip. */
  wayX: number;
  wayY: number;
  /** Where it begins and ends along that direction, from the start of the rip. */
  near: number;
  far: number;
  /** The same for all scraps between these two cracks together, on every sheet. A hand tears through them in one go. */
  first: number;
  last: number;
  middleX: number;
  middleY: number;
  area: number;
  /** Cracks to its left and right, -1 for none. */
  left: number;
  right: number;
  /** Strips with ragged fibre lie a hair behind the ones with a clean lip. */
  layer: number;
}

export interface StripCut {
  strips: Strip[];
  /** Place on the sheet as it was, in world units. */
  flat: Float32Array;
  uv: Float32Array;
  /** Distance to the left crack, way along it, distance to the right crack, way along it. */
  crack: Float32Array;
  /** Number of the left and the right crack. */
  lips: Float32Array;
  count: number;
  depth: number;
}

/** Longest straight piece of a curling strip. */
const FOLD = 0.085;
const TINY = 0.012;

let list = new TriangleList();
let spare = new TriangleList();
const swap = (): void => { [list, spare] = [spare, list]; };

/** Which triangles hang together. Gives the group of every triangle, numbered from 0. */
function groups(from: TriangleList): number[] {
  const triangles = from.size / (STRIDE * 3);
  const parent = Array.from({ length: triangles }, (_, i) => i);
  const root = (index: number): number => { let at = index; while (parent[at] !== at) { parent[at] = parent[parent[at] as number] as number; at = parent[at] as number; } return at; };
  const seen = new Map<number, number>();
  for (let triangle = 0; triangle < triangles; triangle++) {
    for (let i = 0; i < 3; i++) {
      const at = (triangle * 3 + i) * STRIDE;
      const key = Math.round(((from.data[at] as number) + 50) * 4000) * 1e6 + Math.round(((from.data[at + 1] as number) + 50) * 4000);
      const other = seen.get(key);
      if (other === undefined) seen.set(key, triangle); else parent[root(triangle)] = root(other);
    }
  }
  return parent.map((_, i) => root(i));
}

const areaOf = (data: Float32Array, at: number): number => {
  const [ax, ay, bx, by, cx, cy] = [data[at] as number, data[at + 1] as number, data[at + STRIDE] as number, data[at + STRIDE + 1] as number, data[at + STRIDE * 2] as number, data[at + STRIDE * 2 + 1] as number];
  return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
};

/** Cut the sheets along the cracks, with some paper to spare on both sides for the ragged edge, and across, so the strips can curl. */
export function cutStrips(sheets: readonly Sheet[], pole: Point, cracks: readonly Crack[], sectors: readonly Sector[], spareEdge: number): StripCut[] {
  const cuts = sheets.map((sheet): StripCut => {
    const width = sheet.height * sheet.shape.aspect;
    const [atX, atY] = sheet.at;
    const cut = cutSheet(sheet.shape, { width, height: sheet.height, origin: sheet.origin, thickness: 0, flex: 0, bevel: 0 });
    const whole = cut.position.slice(0, cut.front * 3);
    const [sine, cosine] = [Math.sin(sheet.turn ?? 0), Math.cos(sheet.turn ?? 0)];
    if (sheet.turn) for (let i = 0; i < whole.length; i += 3) { const [x, y] = [whole[i] as number, whole[i + 1] as number]; whole[i] = x * cosine - y * sine; whole[i + 1] = x * sine + y * cosine; }
    const strips: Strip[] = [];
    const numbers = { flat: [] as number[], uv: [] as number[], crack: [] as number[], lips: [] as number[] };
    for (const sector of sectors) {
      list.clear();
      list.room((whole.length / 3) * STRIDE);
      for (let i = 0; i < whole.length; i += 3) list.vertex((whole[i] as number) + atX - pole[0], (whole[i + 1] as number) + atY - pole[1], 0, 0, 0, 0, 0);
      for (const [index, side] of [[sector.left, 1], [sector.right, -1]] as const) {
        const crack = cracks[index];
        if (!crack) continue;
        const [inX, inY] = [-crack.wayY * side, crack.wayX * side];
        splitAlong(list, spare, inX, inY, -spareEdge); swap();
        keepBeyond(list, spare, inX, inY, -spareEdge); swap();
      }
      if (list.size === 0) continue;
      const { wayX, wayY } = sector;
      const along = (data: Float32Array, at: number): number => (data[at] as number) * wayX + (data[at + 1] as number) * wayY;
      let [low, high] = [Infinity, -Infinity];
      for (let at = 0; at < list.size; at += STRIDE) { const value = along(list.data, at); low = Math.min(low, value); high = Math.max(high, value); }
      const folds = Math.ceil((high - low) / FOLD);
      for (let i = 1; i < folds; i++) { splitAlong(list, spare, wayX, wayY, low + ((high - low) * i) / folds); swap(); }
      const { data } = list;
      const group = groups(list);
      const area = new Map<number, number>();
      group.forEach((name, triangle) => area.set(name, (area.get(name) ?? 0) + areaOf(data, triangle * 3 * STRIDE)));
      const names = [...area.keys()].sort((a, b) => (area.get(b) ?? 0) - (area.get(a) ?? 0));
      const kept = names.filter((name, i) => i === 0 || (area.get(name) ?? 0) > TINY);
      for (const name of kept) {
        const strip: Strip = { start: numbers.flat.length / 2, end: 0, wayX, wayY, near: Infinity, far: -Infinity, first: 0, last: 0, middleX: 0, middleY: 0, area: 0, left: sector.left, right: sector.right, layer: sector.layer };
        group.forEach((mine, triangle) => {
          /* Crumbs too small to fly alone go with the largest scrap of their sector. */
          if (mine !== name && !(name === kept[0] && !kept.includes(mine))) return;
          const first = triangle * 3 * STRIDE;
          const size = areaOf(data, first);
          if (size < 1e-7) return;
          strip.area += size;
          for (let i = 0; i < 3; i++) {
            const at = first + i * STRIDE;
            const [x, y] = [data[at] as number, data[at + 1] as number];
            const value = along(data, at);
            strip.near = Math.min(strip.near, value);
            strip.far = Math.max(strip.far, value);
            strip.middleX += (x * size) / 3;
            strip.middleY += (y * size) / 3;
            numbers.flat.push(x + pole[0], y + pole[1]);
            const [fromX, fromY] = [x + pole[0] - atX, y + pole[1] - atY];
            numbers.uv.push((fromX * cosine + fromY * sine) / width + sheet.origin[0], 1 - sheet.origin[1] + (fromY * cosine - fromX * sine) / sheet.height);
            for (const [index, side] of [[sector.left, 1], [sector.right, -1]] as const) {
              const crack = cracks[index];
              if (crack) numbers.crack.push((-crack.wayY * x + crack.wayX * y) * side, crack.wayX * x + crack.wayY * y); else numbers.crack.push(9, 0);
            }
            numbers.lips.push(sector.left, sector.right);
          }
        });
        if (strip.area <= 0) continue;
        /* The spare paper around the start of the rip is never seen, so a strip begins at the start itself. */
        strip.near = Math.max(strip.near, 0);
        strip.end = numbers.flat.length / 2;
        strip.middleX /= strip.area;
        strip.middleY /= strip.area;
        strips.push(strip);
      }
    }
    return { strips, flat: new Float32Array(numbers.flat), uv: new Float32Array(numbers.uv), crack: new Float32Array(numbers.crack), lips: new Float32Array(numbers.lips), count: numbers.flat.length / 2, depth: sheet.depth };
  });
  const all = cuts.flatMap((cut) => cut.strips);
  for (const strip of all) {
    const together = all.filter((other) => other.left === strip.left && other.right === strip.right);
    strip.first = Math.min(...together.map((other) => other.near));
    strip.last = Math.max(...together.map((other) => other.far));
  }
  return cuts;
}
