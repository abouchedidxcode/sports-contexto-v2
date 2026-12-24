import { fluffOf } from "../edge/fibres";
import type { PaperOutline } from "../edge/sheet";
import { boundsOf } from "../geometry";
import type { Point } from "../geometry";
import { clamp, ramp, seeded } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import type { StockName } from "../stock/stocks";
import { layStock } from "./fill";
import type { FillLook } from "./fill";
import { foldsOf, pressFolds } from "./folds";
import { read, soft } from "./grain";
import { rgbOf, shadowRoom, withShadow } from "./picture";
import type { Picture } from "./picture";
import { coverageOf, distancesTo, softened, viewOf } from "./plane";

export interface PaperLook extends FillLook {
  /** Colour of the torn core. By itself it suits the stock: cool white on prints, warm on cream, grey in black paper. */
  core?: string;
  /** Sharp folds across this one sheet. 1.5 means one, and every second sheet has another. */
  folds?: number;
  /** Yellowed, handled edges, 0 to 1. Default 0.5. */
  age?: number;
  /** How far the sheet is off the table: 0 no shadow (the stage casts its own), 1 lying, 3 lifted. Default 1. */
  lift?: number;
}

export const coreOf = (stock: StockName, tint?: string): string => (tint ? "#dfe1e1" : stock === "black" ? "#86817a" : stock === "kraft" ? "#dcc6a4" : stock === "news" ? "#e9e2d1" : "#f1ece1");

/** How far from an edge a rip changes the paper, in CSS pixels. */
const REACH = 3.6;
const FLAT = 0.71;
const [LIGHT_X, LIGHT_Y] = [0.31, 0.39];

/** Thin loose fibres as shapes to fill. */
const hairs = (paper: PaperOutline, seed: Seed): Point[][] => fluffOf(paper, seed, paper.unit).loose.map((line) => {
  const half = 0.13 * paper.unit;
  const sides = line.map(([x, y], i): [Point, Point] => {
    const [bx, by] = line[Math.max(0, i - 1)] as Point;
    const [ax, ay] = line[Math.min(line.length - 1, i + 1)] as Point;
    const long = Math.hypot(ax - bx, ay - by) || 1;
    const wide = half * (1 - (i / line.length) * 0.7);
    return [[x - ((ay - by) / long) * wide, y + ((ax - bx) / long) * wide], [x + ((ay - by) / long) * wide, y - ((ax - bx) / long) * wide]];
  });
  return [...sides.map(([a]) => a), ...sides.map(([, b]) => b).reverse()];
});

/** The fibres of the core at any place, in CSS pixels, about -1 to 1. `near` is sharp, `far` is smooth when enlarged. */
export function pulpOf(store: PixelStore, seed: Seed): { near: (x: number, y: number) => number; far: (x: number, y: number) => number } {
  const random = seeded(seed, 361);
  const [dx, dy] = [random() * 512, random() * 512];
  const core = store.stock.core;
  const map = core?.relief;
  if (!core || !map) return { near: () => 0, far: () => 0 };
  const { size, rows } = core;
  return {
    near: (x, y) => (read(map, size, rows, x + dx, y + dy) - 0.5) * 8,
    // Turned a little, so the rows of the baked sheet never line up with the picture.
    far: (x, y) => (soft(map, size, rows, x * 0.81 - y * 0.59 + dy, x * 0.59 + y * 0.81 + dx) - 0.5) * 8,
  };
}

/**
 * Prints one sheet pixel by pixel. Where it was torn, the fibres of the core decide how far the paper reaches and where the print lets go,
 * so the edge stays convincing at any size. `scale` is pixels per unit of the outline. Print a sheet once and keep the picture.
 */
export function printPaper(paper: PaperOutline, look: PaperLook, scale: number, store: PixelStore): Picture {
  const { stock = "cream", tint, folds = 0, age = 0.5, lift = 1, seed = 1 } = look;
  const { unit } = paper;
  const box = boundsOf(paper.points);
  const view = viewOf(box, scale, shadowRoom(lift, unit));
  const { width, height } = view;
  const count = width * height;
  const fine = scale * unit;
  const data = layStock(view, unit, look, store);
  const whole = coverageOf([paper.points], view);
  const out = distancesTo(paper.points, whole, view, REACH * unit);
  // A stretch is torn when either of its ends is: the point on a corner belongs to nobody.
  const torn = Uint8Array.from(paper.rim, (rim, i) => (rim || paper.rim[(i + 1) % paper.rim.length] ? 1 : 0));
  const isTorn = torn.includes(1);
  const inner = isTorn ? distancesTo(paper.face, coverageOf([paper.face], view), view, REACH * unit) : out;
  const edges = age > 0 ? softened(whole, width, height, 5 * fine) : null;
  const { near, far } = pulpOf(store, seed);
  const core = rgbOf(look.core ?? coreOf(stock, tint));
  const crisp = clamp((fine - 2) / 4, 0, 1);

  const solid = whole.slice();
  const print = new Float32Array(count).fill(1);
  const relief = new Float32Array(count).fill(FLAT);
  const nap = isTorn ? new Float32Array(count) : null;
  const [left, top, step] = [view.x / unit, view.y / unit, 1 / fine];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const nearest = out.edge[i] as number;
    const beside = inner.edge[i] as number;
    if (nearest < 0 && beside < 0) continue;
    const away = (out.away[i] as number) / unit;
    const rough = nearest >= 0 ? (torn[nearest] as number) : 0;
    if (away <= -1.4) { solid[i] = 0; relief[i] = 0; continue; }
    if (!rough && beside < 0) {
      relief[i] = 0.2 + ramp(0, 0.7, away) * 0.51;
      continue;
    }
    const [u, v] = [left + (x + 0.5) * step, top + (y + 0.5) * step];
    const nibble = far(u * 0.95, v * 0.95);
    const grain = near(u * 2.6, v * 2.6);
    const reach = away + (nibble * 0.3 + grain * 0.17) * rough;
    if (rough) solid[i] = clamp(reach * fine + 0.5, 0, 1) * (0.8 + 0.2 * ramp(0, 0.8, reach));
    const inside = (inner.away[i] as number) / unit;
    let ink = 1;
    if (beside < 0 ? inside < 0 : torn[beside]) {
      const lets = far(u * 1.1 + 40, v * 1.1 + 90) * 0.3 + near(u * 2.6 + 200, v * 2.6 + 60) * 0.2;
      ink = clamp((inside + lets) * fine + 0.5, 0, 1);
      // Beside the rip some of the print comes off in crumbs.
      if (inside > 0 && ink > 0) ink *= 1 - ramp(2 + inside * 0.35, 2.3 + inside * 0.35, near(u * 1.6 + 77, v * 1.6 + 31));
    }
    print[i] = ink;
    const wrinkle = ink < 1 ? far(u * 0.4 + 130, v * 0.4 + 210) : 0;
    if (nap && ink < 1) nap[i] = wrinkle * 0.8 + grain * 0.75 + (crisp > 0 ? near(u * 5.2 + 19, v * 5.2 + 23) * 0.45 * crisp : 0);
    relief[i] = (rough ? ramp(-0.2, 3.4, reach) * 0.55 : 0.55) + (wrinkle * 0.085 + grain * 0.045) * (1 - ink) + ink * (0.16 + clamp(nibble, -1, 1.4) * 0.1 * ramp(2.6, 0.3, inside));
  }

  const hair = isTorn && fine > 1.2 ? coverageOf(hairs(paper, seed), view) : null;
  const creased = folds > 0 ? pressFolds(foldsOf(box, folds, seed, unit), view, unit) : null;
  const [down, across] = [Math.max(1, Math.round(0.8 * fine)), Math.max(1, Math.round(0.6 * fine))];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const at = i * 4;
    const wisp = hair ? (hair[i] as number) * 0.8 : 0;
    const body = solid[i] as number;
    if (body <= 0 && wisp <= 0) { data[at + 3] = 0; continue; }
    let light = edges ? 1 - (1 - (edges[i] as number)) * age * 0.12 : 1;
    const isEdge = (out.edge[i] as number) >= 0 || (inner.edge[i] as number) >= 0;
    // Most of a sheet is nothing but paper, and that is there already.
    if (!isEdge && wisp === 0 && (!creased || creased.light[i] === 0)) {
      if (light < 0.998) { data[at] = (data[at] as number) * light; data[at + 1] = (data[at + 1] as number) * light; data[at + 2] = (data[at + 2] as number) * light; }
      data[at + 3] = body * 255;
      continue;
    }
    let bare = 1 - (print[i] as number);
    if (isEdge) {
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
        const slopeX = (relief[i + 1] as number) - (relief[i - 1] as number);
        const slopeY = (relief[i + width] as number) - (relief[i - width] as number);
        light += clamp((slopeX * LIGHT_X + slopeY * LIGHT_Y) * 0.5 * fine, -0.28, 0.13);
      }
    }
    if (creased) {
      light += creased.light[i] as number;
      const crack = creased.crack[i] as number;
      // On the line of a fold the ink breaks where the paper stands high.
      if (crack > 0.05) bare = Math.max(bare, crack * ramp(0.5, 1.6, near((left + x * step) * 1.3, (top + y * step) * 1.3) + crack * 0.7) * 0.85);
    }
    // The printed layer stands above the core and darkens it a little on the side away from the light.
    const above = bare > 0 && y >= down && x >= across ? (print[i - down * width - across] as number) * 0.1 : 0;
    const pale = bare > 0 ? (1 + clamp(nap?.[i] ?? 0, -2.4, 2.4) * 0.022) * (1 - above) * bare : 0;
    const keep = (1 - bare) * light;
    data[at] = wisp > body ? core[0] : (data[at] as number) * keep + core[0] * pale * light;
    data[at + 1] = wisp > body ? core[1] : (data[at + 1] as number) * keep + core[1] * pale * light;
    data[at + 2] = wisp > body ? core[2] : (data[at + 2] as number) * keep + core[2] * pale * light;
    data[at + 3] = Math.max(body, wisp) * 255;
  }
  return withShadow({ ...view, data }, lift, unit);
}
