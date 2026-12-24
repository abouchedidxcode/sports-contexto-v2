import type { Box, Point } from "../geometry";
import { between, clamp, ramp, seeded, wander } from "../seed";
import type { Random, Seed } from "../seed";
import { offsetsFrom } from "./plane";
import type { View } from "./plane";

/** Where a sheet was bent and pressed flat again. */
export interface Fold {
  readonly line: readonly Point[];
  /** 0 to 1. */
  readonly depth: number;
  /** 1: a valley, a thin dark line. -1: a ridge that catches the light and cracks first. */
  readonly way: 1 | -1;
  /** How strong it still is at its end. 1 runs from side to side, 0 is a dent that dies out inside the sheet. */
  readonly end: number;
}

/** A line that wanders a little, as creases do. */
function bent(from: Point, angle: number, long: number, unit: number, seed: Seed, salt: number): Point[] {
  const bend = wander(seed, salt);
  const steps = Math.max(6, Math.round(long / (6 * unit)));
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const along = (i / steps) * long;
    const side = (bend(along / (38 * unit)) * 3.4 + bend(300 + along / (9 * unit)) * 0.5) * unit * Math.min(1, along / (12 * unit));
    return [from[0] + Math.cos(angle) * along - Math.sin(angle) * side, from[1] + Math.sin(angle) * along + Math.cos(angle) * side];
  });
}

/** A crease from side to side at a slant: somebody folded the sheet to put it in a pocket. */
function across(box: Box, random: Random, seed: Seed, salt: number, unit: number): Fold {
  const reach = Math.hypot(box.width, box.height);
  const angle = between(random, 0.35, 1.25) * (random() < 0.5 ? 1 : -1) + (random() < 0.3 ? Math.PI / 2 : 0);
  const middle: Point = [box.x + between(random, 0.2, 0.8) * box.width, box.y + between(random, 0.25, 0.75) * box.height];
  const from: Point = [middle[0] - Math.cos(angle) * reach, middle[1] - Math.sin(angle) * reach];
  return { line: bent(from, angle, reach * 2, unit, seed, salt), depth: between(random, 0.5, 0.85), way: random() < 0.6 ? 1 : -1, end: 1 };
}

/** Dents that start at the rim, where fingers held the sheet, and fork on their way in. */
function dents(box: Box, random: Random, seed: Seed, salt: number, unit: number): Fold[] {
  const isLevel = random() < box.width / (box.width + box.height);
  const [place, far] = [between(random, 0.08, 0.92), random() < 0.5];
  const from: Point = isLevel ? [box.x + place * box.width, far ? box.y + box.height : box.y] : [far ? box.x + box.width : box.x, box.y + place * box.height];
  const inward = isLevel ? (far ? -Math.PI / 2 : Math.PI / 2) : far ? Math.PI : 0;
  const angle = inward + between(random, 0.25, 0.95) * (random() < 0.5 ? 1 : -1);
  const long = Math.min(box.width, box.height) * between(random, 0.45, 1.05);
  const line = bent(from, angle, long, unit, seed, salt);
  const way = random() < 0.65 ? 1 : -1;
  const out: Fold[] = [{ line, depth: between(random, 0.6, 1), way, end: 0 }];
  if (random() < 0.6) {
    const fork = line[Math.floor(line.length * between(random, 0.35, 0.6))] as Point;
    out.push({ line: bent(fork, angle + between(random, 0.4, 0.9) * (random() < 0.5 ? 1 : -1), long * between(random, 0.35, 0.6), unit, seed, salt + 40), depth: between(random, 0.4, 0.7), way, end: 0 });
  }
  return out;
}

/** Creases of one sheet. `count` may be a fraction: 1.5 is one, and every second sheet has another. */
export function foldsOf(box: Box, count: number, seed: Seed, unit = 1): Fold[] {
  const random = seeded(seed, 511);
  const total = Math.floor(count) + (random() < count % 1 ? 1 : 0);
  return Array.from({ length: total }, (_, i) => (random() < 0.34 ? [across(box, random, seed, 520 + i, unit)] : dents(box, random, seed, 520 + i, unit))).flat();
}

export interface FoldPlanes {
  /** Light on the slopes of the folds: above 0 lit, below 0 in shade. */
  readonly light: Float32Array;
  /** How far the paper broke open on the very line, 0 to 1. There the print comes off. */
  readonly crack: Float32Array;
}

/** Folds as light and cracks, pixel by pixel. */
export function pressFolds(folds: readonly Fold[], view: View, unit: number, seed: Seed = 1): FoldPlanes {
  const light = new Float32Array(view.width * view.height);
  const crack = new Float32Array(view.width * view.height);
  folds.forEach(({ line, depth, way, end }, index) => {
    const { off, share, touched } = offsetsFrom(line, view, 9 * unit);
    const [first, last] = [line[0] as Point, line[line.length - 1] as Point];
    // Which side of the line lies towards the light, for the whole fold.
    const facing = Math.sign(-(last[1] - first[1]) * 0.62 + (last[0] - first[0]) * 0.78) * way || 1;
    const long = line.reduce((sum, at, i) => (i ? sum + Math.hypot(at[0] - (line[i - 1] as Point)[0], at[1] - (line[i - 1] as Point)[1]) : 0), 0) / unit;
    const [press, broken] = [wander(seed, 560 + index), wander(seed, 580 + index)];
    for (const i of touched) {
      const along = share[i] as number;
      const walked = along * long;
      // Fingers press harder here and there, so a crease comes and goes.
      const strength = depth * (0.62 + 0.38 * press(walked / 17)) * (end + (1 - end) * ramp(1, 0.25, along));
      const away = ((off[i] as number) / unit) * facing;
      const near = Math.abs(away);
      const slope = away > 0 ? Math.exp(-away / 2.8) * 0.07 : -Math.exp(away / 3.2) * 0.17;
      const edge = (way === 1 ? -0.3 : 0.1) * Math.exp(-(near * near) / 0.16) * (0.5 + 0.5 * press(walked / 5 + 90));
      light[i] = (light[i] as number) + (slope + edge) * strength * ramp(9, 5, near);
      const open = ramp(0.2, 0.75, broken(walked / 21)) * (0.6 + 0.4 * broken(walked / 3.1 + 50)) * (0.35 + 0.65 * end);
      crack[i] = Math.max(crack[i] as number, clamp(strength * 1.3, 0, 1) * open * Math.exp(-(near * near) / 0.3));
    }
  });
  return { light, crack };
}
