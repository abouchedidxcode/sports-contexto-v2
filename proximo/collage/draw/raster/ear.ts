import type { PaperOutline } from "../edge/sheet";
import type { Box, Point } from "../geometry";
import { boundsOf, turnOf } from "../geometry";
import { ramp } from "../seed";
import type { Rgb } from "./picture";
import { coverageOf, softened } from "./plane";
import type { View } from "./plane";

export type Corner = "nw" | "ne" | "se" | "sw";
/** A corner that was folded over and shows the back of the sheet. */
export interface Ear {
  readonly corner: Corner;
  /** Length of the folded sides, in CSS pixels. */
  readonly size: number;
}

/** What the fold leaves of the sheet, and the flap that lies on it now. */
export interface EaredPaper { readonly sheet: Pick<PaperOutline, "points" | "face" | "rim">; readonly flap: readonly Point[]; readonly crease: readonly [Point, Point] }

const SIDES: Readonly<Record<Corner, Point>> = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1] };

/** Folds a corner over: the outline loses it, and its mirror image becomes the flap. */
export function foldCorner(paper: Pick<PaperOutline, "points" | "face" | "rim" | "unit">, { corner, size }: Ear): EaredPaper {
  const box: Box = boundsOf(paper.points);
  const [sideX, sideY] = SIDES[corner];
  const tip: Point = [sideX > 0 ? box.x + box.width : box.x, sideY > 0 ? box.y + box.height : box.y];
  // The fold is never quite at 45 degrees.
  const [reachX, reachY] = [size * paper.unit * 1.08, size * paper.unit * 0.94];
  const [from, to]: [Point, Point] = [[tip[0] - sideX * reachX, tip[1]], [tip[0], tip[1] - sideY * reachY]];
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  let [nx, ny] = [-(to[1] - from[1]) / long, (to[0] - from[0]) / long];
  if ((tip[0] - from[0]) * nx + (tip[1] - from[1]) * ny < 0) [nx, ny] = [-nx, -ny];
  const beyond = ([x, y]: Point): number => (x - from[0]) * nx + (y - from[1]) * ny;
  const count = paper.points.length;
  const [points, face, rim]: [Point[], Point[], (Point | null)[]] = [[], [], []];
  const cut: Point[] = [];
  const crossings: Point[] = [];
  paper.points.forEach((at, i) => {
    const next = paper.points[(i + 1) % count] as Point;
    const [own, other] = [beyond(at), beyond(next)];
    if (own <= 0) { points.push(at); face.push(paper.face[i] as Point); rim.push(paper.rim[i] as Point | null); } else cut.push(at);
    if (own > 0 === other > 0) return;
    const share = own / (own - other);
    const meet: Point = [at[0] + (next[0] - at[0]) * share, at[1] + (next[1] - at[1]) * share];
    points.push(meet); face.push(meet); rim.push(null);
    cut.push(meet);
    crossings.push(meet);
  });
  // The flap is a little shorter than what was folded: paper needs some length to go around.
  const flap = cut.map((at): Point => { const deep = beyond(at) * 1.94; return [at[0] - nx * deep, at[1] - ny * deep]; });
  const [start, stop] = [crossings[0] ?? from, crossings[1] ?? to];
  // The cut-off corner may begin in the middle of the list: turn it so that it starts at the fold.
  const at = Math.max(0, cut.indexOf(start));
  const other = Math.max(0, cut.indexOf(stop));
  const begin = (at + 1) % Math.max(1, cut.length) === other ? other : at;
  return { sheet: { points, face, rim }, flap: [...flap.slice(begin), ...flap.slice(0, begin)], crease: [start, stop] };
}

/** Lays the flap on finished pixels: its shadow on the sheet, a round fold in the light, the tip standing up a little. */
export function printFlap(data: Uint8ClampedArray, body: Float32Array, view: View, unit: number, { flap, crease }: EaredPaper, back: Rgb, grain: (x: number, y: number) => number): void {
  const { width, height, scale } = view;
  const outline = turnOf(flap) < 0 ? [...flap].reverse() : flap;
  const cover = coverageOf([outline], view);
  const fine = scale * unit;
  const [from, to] = crease;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const reach = Math.max(...flap.map(([x, y]) => Math.abs((x - from[0]) * (to[1] - from[1]) - (y - from[1]) * (to[0] - from[0])) / long)) / unit;
  const [soft, tight] = [softened(cover, width, height, 2.1 * fine), softened(cover, width, height, 0.7 * fine)];
  const [dx, dy] = [Math.round(1.1 * fine), Math.round(1.7 * fine)];
  const [tx, ty] = [Math.round(0.35 * fine), Math.round(0.6 * fine)];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const own = cover[i] as number;
    if (own < 1 && (body[i] as number) > 0) {
      const wide = x >= dx && y >= dy ? (soft[(y - dy) * width + x - dx] as number) : 0;
      const close = x >= tx && y >= ty ? (tight[(y - ty) * width + x - tx] as number) : 0;
      const dark = 1 - (1 - wide * 0.34) * (1 - close * 0.36) * 1;
      for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = (data[i * 4 + channel] as number) * (1 - dark * (1 - own));
    }
    if (own <= 0) continue;
    const [px, py] = [view.x + (x + 0.5) / scale, view.y + (y + 0.5) / scale];
    const up = Math.abs((px - from[0]) * (to[1] - from[1]) - (py - from[1]) * (to[0] - from[0])) / long / unit;
    // Round at the fold, then a slope that leans back into the light towards the tip.
    const light = 0.86 + ramp(0, 1.6, up) * 0.1 + ramp(reach * 0.35, reach, up) * 0.06 - Math.exp(-((up - reach * 0.42) ** 2) / (reach * reach * 0.035 + 0.1)) * 0.035 + grain(px / unit, py / unit) * 0.011;
    for (let channel = 0; channel < 3; channel++) data[i * 4 + channel] = (data[i * 4 + channel] as number) * (1 - own) + Math.min(255, (back[channel] as number) * light) * own;
    body[i] = Math.max(body[i] as number, own);
  }
}
