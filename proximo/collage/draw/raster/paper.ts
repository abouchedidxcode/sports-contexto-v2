import { fluffOf } from "../edge/fibres";
import type { PaperOutline } from "../edge/sheet";
import { boundsOf } from "../geometry";
import type { Point } from "../geometry";
import { clamp, ramp, seeded } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { STOCKS } from "../stock/stocks";
import type { StockName, WearName } from "../stock/stocks";
import { foldsOf, pressFolds } from "./folds";
import { coarse, read, soft } from "./grain";
import { hardLight, rgbOf, withShadow } from "./picture";
import type { Picture } from "./picture";
import { coverageOf, distancesTo, softened, viewOf } from "./plane";

export interface PaperLook {
  /** What the sheet is. Default cream. */
  stock?: StockName;
  /** Printed in this colour instead of the paper's own. */
  tint?: string;
  /** Colour of the torn core. By itself it suits the stock: cool white on prints, warm on cream, grey in black paper. */
  core?: string;
  /** Scratches and old wrinkles from the baked sheet, 0 to 1. */
  wear?: number;
  /** Sharp folds across this one sheet. 1.5 means one, and every second sheet has another. */
  folds?: number;
  /** Yellowed, handled edges, 0 to 1. Default 0.5. */
  age?: number;
  /** How far the sheet is off the table: 0 no shadow (the stage casts its own), 1 lying, 3 lifted. Default 1. */
  lift?: number;
  seed?: Seed;
}

export const coreOf = (stock: StockName, tint?: string): string => (tint ? "#dfe1e1" : stock === "black" ? "#86817a" : stock === "kraft" ? "#dcc6a4" : stock === "news" ? "#e9e2d1" : "#f1ece1");

const REACH = 4.6;
const [LIGHT_X, LIGHT_Y] = [0.62, 0.78];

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

/**
 * Prints one sheet pixel by pixel. Where it was torn, the fibres of the core decide how far the paper reaches and where the print lets go,
 * so the edge stays convincing at any size. `scale` is pixels per unit of the outline. Print a sheet once and keep the picture.
 */
export function printPaper(paper: PaperOutline, look: PaperLook, scale: number, store: PixelStore): Picture {
  const { stock = "cream", tint, wear = 0, folds = 0, age = 0.5, lift = 1, seed = 1 } = look;
  const { unit } = paper;
  const random = seeded(seed, 361);
  const box = boundsOf(paper.points);
  const view = viewOf(box, scale, (2.4 + lift * 7) * unit);
  const { width, height } = view;
  const count = width * height;
  const fine = scale * unit;
  const whole = coverageOf([paper.points], view);
  const out = distancesTo(paper.points, whole, view, REACH * unit);
  // A stretch is torn when either of its ends is: the point on a corner belongs to nobody.
  const torn = Uint8Array.from(paper.rim, (rim, i) => (rim || paper.rim[(i + 1) % paper.rim.length] ? 1 : 0));
  const isTorn = torn.includes(1);
  const inner = isTorn ? distancesTo(paper.face, coverageOf([paper.face], view), view, REACH * unit) : out;
  const hair = isTorn && fine > 1.2 ? coverageOf(hairs(paper, seed), view) : null;
  const edges = age > 0 ? softened(whole, width, height, 5 * fine) : null;
  const creased = folds > 0 ? pressFolds(foldsOf(box, folds, seed, unit), view, unit) : null;

  const face = store.stock[tint ? "poster" : stock];
  const pulp = store.stock.core;
  const marks = store.wear[(stock === "black" && !tint ? "black" : "poster") satisfies WearName];
  const base = rgbOf(tint ?? STOCKS[stock].paper);
  const core = rgbOf(look.core ?? coreOf(stock, tint));
  const shift = (): number => random() * 512;
  const [faceX, faceY, coreX, coreY, wearX, wearY] = [shift(), shift(), shift(), shift(), shift() * 2, shift() * 2];
  const map = pulp?.relief;
  const pulpRows = pulp?.rows ?? 1;
  const pulpSize = pulp?.size ?? 1;
  const near = (x: number, y: number): number => (map ? (read(map, pulpSize, pulpRows, x + coreX, y + coreY) - 0.5) * 8 : 0);
  // Turned a little, so the rows of the baked sheet never line up with the picture.
  const far = (x: number, y: number): number => (map ? (soft(map, pulpSize, pulpRows, x * 0.81 - y * 0.59 + coreY, x * 0.59 + y * 0.81 + coreX) - 0.5) * 8 : 0);
  /** Sheets are never quite flat. */
  const cockle = coarse(width, height, Math.max(4, Math.round(8 * fine)), (x, y) => far((x / fine) * 0.035, (y / fine) * 0.035));
  // Close up, one pixel of the baked sheet covers several of ours: a finer layer keeps it crisp.
  const crisp = clamp((fine - 2) / 4, 0, 1);

  const solid = new Float32Array(count);
  const print = new Float32Array(count);
  const relief = new Float32Array(count);
  const nap = new Float32Array(count);
  for (let y = 0, i = 0; y < height; y++) {
    const v = (view.y + (y + 0.5) / scale) / unit;
    for (let x = 0; x < width; x++, i++) {
      const away = (out.away[i] as number) / unit;
      if (away <= -1.4) continue;
      const u = (view.x + (x + 0.5) / scale) / unit;
      const nearest = out.edge[i] as number;
      const rough = nearest >= 0 ? (torn[nearest] as number) : 0;
      if (!rough && (inner.edge[i] as number) < 0) {
        solid[i] = nearest < 0 ? (whole[i] as number) : clamp(away * fine + 0.5, 0, 1);
        print[i] = 1;
        relief[i] = nearest < 0 ? 0.71 : 0.2 + ramp(0, 0.7, away) * 0.51;
        continue;
      }
      const nibble = far(u * 0.95, v * 0.95);
      const grain = near(u * 2.6, v * 2.6);
      const reach = away + (nibble * 0.3 + grain * 0.17) * rough;
      solid[i] = clamp(reach * fine + 0.5, 0, 1) * (rough ? 0.8 + 0.2 * ramp(0, 0.8, reach) : 1);
      const inside = (inner.away[i] as number) / unit;
      const beside = inner.edge[i] as number;
      let ink = 1;
      if (beside < 0 ? inside < 0 : torn[beside]) {
        const lets = far(u * 1.1 + 40, v * 1.1 + 90) * 0.3 + near(u * 2.6 + 200, v * 2.6 + 60) * 0.2;
        ink = clamp((inside + lets) * fine + 0.5, 0, 1);
        // Beside the rip some of the print comes off in crumbs.
        if (inside > 0) ink *= 1 - ramp(2 + inside * 0.35, 2.3 + inside * 0.35, near(u * 1.6 + 77, v * 1.6 + 31));
      }
      print[i] = ink;
      const wrinkle = far(u * 0.4 + 130, v * 0.4 + 210);
      nap[i] = wrinkle * 0.8 + grain * 0.75 + near(u * 5.2 + 19, v * 5.2 + 23) * 0.45 * crisp;
      relief[i] = (rough ? ramp(-0.2, 3.4, reach) * 0.55 : 0.55) + (wrinkle * 0.085 + grain * 0.045) * (1 - ink) + ink * (0.16 + clamp(nibble, -1, 1.4) * 0.1 * ramp(2.6, 0.3, inside));
    }
  }

  const data = new Uint8ClampedArray(count * 4);
  const [down, across] = [Math.max(1, Math.round(0.8 * fine)), Math.max(1, Math.round(0.6 * fine))];
  const bright = face?.tile;
  const isClose = fine > 2.3;
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const wisp = hair ? (hair[i] as number) * 0.8 : 0;
    const body = solid[i] as number;
    if (body <= 0 && wisp <= 0) continue;
    const ink = print[i] as number;
    const u = (view.x + (x + 0.5) / scale) / unit;
    const v = (view.y + (y + 0.5) / scale) / unit;
    let light = 1 + cockle(x, y) * 0.008;
    if (edges) light -= (1 - (edges[i] as number)) * age * 0.12;
    if (x > 0 && y > 0 && x < width - 1 && y < height - 1 && body > 0) {
      const slopeX = ((relief[i + 1] as number) - (relief[i - 1] as number)) * 0.5 * fine;
      const slopeY = ((relief[i + width] as number) - (relief[i - width] as number)) * 0.5 * fine;
      light += clamp((slopeX * LIGHT_X + slopeY * LIGHT_Y) * 0.5, -0.28, 0.13);
    }
    let wear2 = 0.5;
    if (marks && wear > 0) wear2 += (read(marks.marks, marks.size, marks.size, u * 2 + wearX, v * 2 + wearY) - 0.5) * wear;
    let bare = 1 - ink;
    if (creased) {
      light += creased.light[i] as number;
      const crack = creased.crack[i] as number;
      // On the line of a fold the ink breaks where the paper stands high.
      if (crack > 0.05) bare = Math.max(bare, crack * ramp(0.5, 1.6, near(u * 1.3, v * 1.3) + crack * 0.7) * 0.85);
    }
    const detail = crisp > 0 && face?.relief ? 1 + (read(face.relief, face.size, face.rows, u * 5.7 - v * 1.3 + faceY, v * 5.7 + u * 1.3 + faceX) - 0.5) * 0.12 * crisp : 1;
    // The printed layer stands above the core and darkens it a little on the side away from the light.
    const above = bare > 0 && y >= down && x >= across ? (print[i - down * width - across] as number) * 0.1 : 0;
    const pale = (1 + clamp(nap[i] as number, -2.4, 2.4) * 0.022) * (1 - above);
    for (let c = 0; c < 3; c++) {
      let tone = base[c] as number;
      if (bright && face) {
        const [s, t] = [u * 2 + faceX, v * 2 + faceY];
        let grain: number;
        if (isClose) {
          const [fs, ft] = [Math.floor(s), Math.floor(t)];
          const [ds, dt] = [s - fs, t - ft];
          const [l, r] = [((fs % face.size) + face.size) % face.size, (((fs + 1) % face.size) + face.size) % face.size];
          const [a, b] = [(((ft % face.rows) + face.rows) % face.rows) * face.size, ((((ft + 1) % face.rows) + face.rows) % face.rows) * face.size];
          grain = ((bright[(a + l) * 4 + c] as number) * (1 - ds) + (bright[(a + r) * 4 + c] as number) * ds) * (1 - dt) + ((bright[(b + l) * 4 + c] as number) * (1 - ds) + (bright[(b + r) * 4 + c] as number) * ds) * dt;
        } else grain = bright[(((Math.floor(t) % face.rows) + face.rows) % face.rows * face.size + (((Math.floor(s) % face.size) + face.size) % face.size)) * 4 + c] as number;
        tone = tint ? hardLight(tone / 255, grain / 255) * 255 : grain;
      }
      if (wear2 !== 0.5) tone = hardLight(clamp(tone / 255, 0, 1), clamp(wear2, 0, 1)) * 255;
      tone = (tone * detail * (1 - bare) + (core[c] as number) * pale * bare) * light;
      data[i * 4 + c] = wisp > body ? (core[c] as number) * 0.97 : tone;
    }
    data[i * 4 + 3] = Math.max(body, wisp) * 255;
  }
  return withShadow({ ...view, data }, lift);
}
