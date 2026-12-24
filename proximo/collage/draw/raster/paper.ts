import { fluffOf } from "../edge/fibres";
import type { PaperOutline } from "../edge/sheet";
import { boundsOf, lengthOf, turnOf } from "../geometry";
import type { Point } from "../geometry";
import { clamp, mix, ramp } from "../seed";
import type { Seed } from "../seed";
import type { PixelStore } from "../stock/pixels";
import { foldCorner, printFlap } from "./ear";
import type { Ear } from "./ear";
import { layStock } from "./fill";
import type { FillLook } from "./fill";
import { foldsOf, pressFolds } from "./folds";
import { rgbOf, shadowRoom, withShadow } from "./picture";
import type { Picture } from "./picture";
import { coverageOf, distancesTo, softened, viewOf } from "./plane";
import type { View } from "./plane";
import { coreOf, pulpOf } from "./pulp";
import type { Pulp } from "./pulp";

export interface PaperLook extends FillLook {
  /** Colour of the torn core. By itself it suits the stock: cool white on prints, warm on cream, grey in black paper. */
  core?: string;
  /** Creases in this one sheet. 1.5 means one, and every second sheet has another. */
  folds?: number;
  /** Yellowed, handled edges, 0 to 1. Default 0.5. */
  age?: number;
  /** Ink gone along the rim and at the corners, 0 to 1. Default 0.4 on coloured and black paper, elsewhere there is no ink to lose. */
  rubbed?: number;
  /** A corner folded over, back of the paper up. */
  ear?: Ear;
  /** How far the sheet is off the table: 0 no shadow (the stage casts its own), 1 lying, 3 lifted. Default 1. */
  lift?: number;
}

type Rims = Pick<PaperOutline, "points" | "face" | "rim">;

/** How far from an edge a rip changes the paper, in CSS pixels. */
const REACH = 3.6;
const FLAT = 0.5;
const [LIGHT_X, LIGHT_Y] = [0.31, 0.39];

/** Thin loose fibres as shapes to fill. */
const hairs = (paper: PaperOutline, seed: Seed): Point[][] => fluffOf(paper, seed, paper.unit).loose.map((line) => {
  const half = 0.11 * paper.unit;
  const sides = line.map(([x, y], i): [Point, Point] => {
    const [bx, by] = line[Math.max(0, i - 1)] as Point;
    const [ax, ay] = line[Math.min(line.length - 1, i + 1)] as Point;
    const long = Math.hypot(ax - bx, ay - by) || 1;
    const wide = half * (1 - (i / line.length) * 0.7);
    return [[x - ((ay - by) / long) * wide, y + ((ax - bx) / long) * wide], [x + ((ay - by) / long) * wide, y - ((ax - bx) / long) * wide]];
  });
  return [...sides.map(([left]) => left), ...sides.map(([, right]) => right).reverse()];
});

/** The rims of a sheet, pixel by pixel. */
interface Edges {
  /** Paper there, 0 to 1. */
  readonly solid: Float32Array;
  /** Print still on it, 0 to 1. */
  readonly print: Float32Array;
  readonly relief: Float32Array;
  /** 1 near an edge: everything else is nothing but paper. */
  readonly isNear: Uint8Array;
}

/** The fibres decide how far the paper reaches and where the print lets go, so a rip convinces at any size. */
function edgesOf({ points, face, rim }: Rims, view: View, unit: number, { near, far }: Pulp, whole: Float32Array): Edges {
  const { width, height, scale } = view;
  const fine = scale * unit;
  const out = distancesTo(points, whole, view, REACH * unit);
  // A stretch is torn when either of its ends is: the point on a corner belongs to nobody.
  const torn = Uint8Array.from(rim, (way, i) => (way || rim[(i + 1) % rim.length] ? 1 : 0));
  const inner = torn.includes(1) ? distancesTo(face, coverageOf([face], view), view, REACH * unit) : out;
  const count = width * height;
  const [solid, print, relief, isNear] = [whole.slice(), new Float32Array(count).fill(1), new Float32Array(count).fill(FLAT), new Uint8Array(count)];
  const [left, top, step] = [view.x / unit, view.y / unit, 1 / fine];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const nearest = out.edge[i] as number;
    const beside = inner.edge[i] as number;
    if (nearest < 0 && beside < 0) continue;
    isNear[i] = 1;
    const away = (out.away[i] as number) / unit;
    const rough = nearest >= 0 ? (torn[nearest] as number) : 0;
    if (away <= -1.4) { solid[i] = 0; relief[i] = 0; continue; }
    if (!rough && beside < 0) { relief[i] = 0.14 + ramp(0, 0.7, away) * 0.36; continue; }
    const [cssX, cssY] = [left + (x + 0.5) * step, top + (y + 0.5) * step];
    const nibble = far(cssX * 0.95, cssY * 0.95);
    const reach = away + (nibble * 0.3 + near(cssX * 2.2, cssY * 2.2) * 0.13) * rough;
    if (rough) solid[i] = clamp(reach * fine + 0.5, 0, 1);
    const inside = (inner.away[i] as number) / unit;
    let ink = 1;
    if (beside < 0 ? inside < 0 : torn[beside]) {
      const lets = far(cssX * 1.1 + 40, cssY * 1.1 + 90) * 0.32 + near(cssX * 2.2 + 200, cssY * 2.2 + 60) * 0.17;
      ink = clamp((inside + lets) * fine + 0.5, 0, 1);
      // Beside the rip some of the print comes off in crumbs, and a few crumbs of it stay on the core.
      const crumb = near(cssX * 1.5 + 77, cssY * 1.5 + 31);
      if (inside > 0) ink *= 1 - ramp(1.7 + inside * 0.4, 2 + inside * 0.4, crumb);
      else if (inside > -1.3) ink = Math.max(ink, ramp(1.9 - inside * 0.7, 2.2 - inside * 0.7, -crumb));
    }
    print[i] = ink;
    relief[i] = (rough ? ramp(-0.2, 1.1, reach) * 0.34 : 0.34) + ink * 0.16;
  }
  return { solid, print, relief, isNear };
}

/**
 * Prints one sheet pixel by pixel: stock, rips, creases, worn corners, age and shadow. `scale` is pixels per unit of the outline.
 * Print a sheet once and keep the picture: a panel takes about a tenth of a second, a tag a few milliseconds.
 */
export function printPaper(paper: PaperOutline, look: PaperLook, scale: number, store: PixelStore): Picture {
  const { stock = "cream", tint, folds = 0, age = 0.5, lift = 1, seed = 1, ear } = look;
  const { unit } = paper;
  const box = boundsOf(paper.points);
  const view = viewOf(box, scale, shadowRoom(lift, unit));
  const { width, height } = view;
  const fine = scale * unit;
  // Fingers are the same size for every sheet: a small star would be nothing but worn corners, so little pieces are spared.
  const body = Math.abs(turnOf(paper.points)) / 2 / (lengthOf(paper.points, true) || 1) / unit;
  const rubbed = (look.rubbed ?? (tint || stock === "black" ? 0.4 : 0)) * mix(0.3, 1, ramp(3, 13, body));
  const eared = ear ? foldCorner(paper, ear) : null;
  const rims: Rims = eared?.sheet ?? paper;
  const pulp = pulpOf(store, seed);
  const { near, far, grain } = pulp;
  const data = layStock(view, unit, look, store);
  const whole = coverageOf([rims.points], view);
  const { solid, print, relief, isNear } = edgesOf(rims, view, unit, pulp, whole);
  const handled = age > 0 || rubbed > 0 ? softened(whole, width, height, Math.min(5, 1 + body * 0.35) * fine) : null;
  const core = rgbOf(look.core ?? coreOf(stock, tint));
  const hair = !eared && rims.rim.some(Boolean) && fine > 1.2 ? coverageOf(hairs(paper, seed), view) : null;
  const creased = folds > 0 ? pressFolds(foldsOf(box, folds, seed, unit), view, unit, seed) : null;
  const closer = clamp((fine - 3) / 4, 0, 1);
  const [left, top, step] = [view.x / unit, view.y / unit, 1 / fine];
  const [down, right] = [Math.max(1, Math.round(0.8 * fine)), Math.max(1, Math.round(0.6 * fine))];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const at = i * 4;
    const wisp = hair ? (hair[i] as number) * 0.62 : 0;
    const there = solid[i] as number;
    if (there <= 0 && wisp <= 0) { data[at + 3] = 0; continue; }
    const middle = handled ? (handled[i] as number) : 1;
    let light = 1 - (1 - middle) * age * 0.1;
    let bare = 1 - (print[i] as number);
    const [cssX, cssY] = [left + (x + 0.5) * step, top + (y + 0.5) * step];
    if (isNear[i] && x > 0 && y > 0 && x < width - 1 && y < height - 1) {
      const slopeX = (relief[i + 1] as number) - (relief[i - 1] as number);
      const slopeY = (relief[i + width] as number) - (relief[i - width] as number);
      light += clamp((slopeX * LIGHT_X + slopeY * LIGHT_Y) * 0.5 * fine, -0.2, 0.09);
    }
    if (creased) {
      light += creased.light[i] as number;
      const crack = creased.crack[i] as number;
      // Where the paper broke open on a crease the print comes off in splinters.
      if (crack > 0.04) bare = Math.max(bare, ramp(0.5, 0.95, crack * 1.15 + near(cssX * 1.9, cssY * 1.9) * 0.24) * 0.9);
    }
    if (rubbed > 0 && middle < 0.7) {
      // Hands take the ink off the corners first. Along the rim only the very edge goes, in fine grains.
      const worn = (ramp(0.56, 0.2, middle) * 2.3 + ramp(0.6, 0.48, middle) * 0.75) * rubbed;
      const grains = near(cssX * 2.6 + 310, cssY * 2.6 + 120) * 0.62 + near(cssX * 1.1 + 40, cssY * 1.1 + 220) * 0.55 + far(cssX * 0.3 + 20, cssY * 0.3 + 60) * 0.75;
      bare = Math.max(bare, ramp(1.45, 2.05, grains + worn) * 0.78);
    }
    if (bare > 0 || wisp > 0) {
      // Torn fibre is flat and dull: fine grain, a few soft smudges, and the thin shadow of the printed layer above it.
      const above = y >= down && x >= right ? (print[i - down * width - right] as number) * 0.07 : 0;
      const felt = grain(cssX, cssY) + (closer > 0 ? grain(cssX * 2.3 + 40, cssY * 2.3 + 70) * 0.7 * closer : 0);
      const pale = (1 + felt * 0.0125 + near(cssX * 1.2 + 11, cssY * 1.2 + 53) * 0.007 + far(cssX * 0.1 + 71, cssY * 0.1 + 19) * 0.016) * (1 - above);
      const share = wisp > there ? 1 : bare;
      for (let channel = 0; channel < 3; channel++) data[at + channel] = (data[at + channel] as number) * (1 - share) + (core[channel] as number) * pale * share;
    }
    if (Math.abs(light - 1) > 0.002) for (let channel = 0; channel < 3; channel++) data[at + channel] = (data[at + channel] as number) * light;
    data[at + 3] = Math.max(there, wisp) * 255;
  }
  if (eared) {
    printFlap(data, solid, view, unit, eared, rgbOf(tint || stock === "black" ? "#e6dfcf" : "#efe6d2"), grain);
    for (let i = 0; i < solid.length; i++) data[i * 4 + 3] = Math.max(data[i * 4 + 3] as number, (solid[i] as number) * 255);
  }
  return withShadow({ ...view, data }, lift, unit);
}
