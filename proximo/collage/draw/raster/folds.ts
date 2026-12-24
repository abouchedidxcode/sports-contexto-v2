import type { Box, Point } from "../geometry";
import { between, ramp, seeded, wander } from "../seed";
import type { Seed } from "../seed";
import type { View } from "./plane";

/** Where a sheet was folded and pressed flat again. */
export interface Fold {
  readonly line: readonly Point[];
  /** 0 to 1. */
  readonly depth: number;
  /** 1: a valley, dark on the side away from the light. -1: a ridge, where the ink cracks. */
  readonly way: 1 | -1;
}

/** Folds across a sheet: long, nearly straight, at odd angles. `count` may be a fraction. */
export function foldsOf(box: Box, count: number, seed: Seed, unit = 1): Fold[] {
  const random = seeded(seed, 511);
  const total = Math.floor(count) + (random() < count % 1 ? 1 : 0);
  const reach = Math.hypot(box.width, box.height);
  return Array.from({ length: total }, (_, i) => {
    const bend = wander(seed, 520 + i);
    // Hands fold a scrap at a slant, rarely along its sides.
    const angle = between(random, 0.35, 1.25) * (random() < 0.5 ? 1 : -1) + (random() < 0.3 ? Math.PI / 2 : 0);
    const [cx, cy] = [box.x + between(random, 0.14, 0.86) * box.width, box.y + between(random, 0.2, 0.8) * box.height];
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const [from, to] = [random() < 0.4 ? -between(random, 0.1, 0.45) : -1, random() < 0.4 ? between(random, 0.1, 0.45) : 1];
    const steps = Math.max(8, Math.round((reach * (to - from)) / (7 * unit)));
    const line = Array.from({ length: steps + 1 }, (__, k): Point => {
      const along = (from + ((to - from) * k) / steps) * reach;
      const side = (bend(along / (46 * unit)) * 2.6 + bend(300 + along / (9 * unit)) * 0.35) * unit;
      return [cx + dx * along - dy * side, cy + dy * along + dx * side];
    });
    return { line, depth: between(random, 0.55, 1), way: random() < 0.6 ? 1 : -1 };
  });
}

export interface FoldPlanes {
  /** Light on the slopes of the folds: above 0 lit, below 0 in shade. */
  readonly light: Float32Array;
  /** 1 on the very line, where print cracks. */
  readonly crack: Float32Array;
}

/** Folds as light and cracks, pixel by pixel. */
export function pressFolds(folds: readonly Fold[], view: View, unit: number): FoldPlanes {
  const { width, height, scale } = view;
  const light = new Float32Array(width * height);
  const crack = new Float32Array(width * height);
  const reach = 7 * unit * scale;
  for (const { line, depth, way } of folds) {
    const near = new Float32Array(width * height).fill(reach);
    const share = new Float32Array(width * height);
    for (let i = 1; i < line.length; i++) {
      const [from, to] = [line[i - 1] as Point, line[i] as Point];
      const [px, py] = [(from[0] - view.x) * scale - 0.5, (from[1] - view.y) * scale - 0.5];
      const [dx, dy] = [(to[0] - from[0]) * scale, (to[1] - from[1]) * scale];
      const long = Math.hypot(dx, dy) || 1;
      const fade = Math.min(1, (i - 1) / 4, (line.length - i) / 4);
      for (let y = Math.max(0, Math.ceil(Math.min(py, py + dy) - reach)); y <= Math.min(height - 1, Math.max(py, py + dy) + reach); y++) for (let x = Math.max(0, Math.ceil(Math.min(px, px + dx) - reach)); x <= Math.min(width - 1, Math.max(px, px + dx) + reach); x++) {
        const along = ((x - px) * dx + (y - py) * dy) / long;
        if (along < -1 || along > long + 1) continue;
        const off = ((y - py) * dx - (x - px) * dy) / long;
        const at = y * width + x;
        if (Math.abs(off) < Math.abs(near[at] as number)) { near[at] = off; share[at] = depth * fade; }
      }
    }
    // Which side of the line lies towards the light, for the whole fold.
    const [first, last] = [line[0] as Point, line[line.length - 1] as Point];
    const facing = Math.sign(-(last[1] - first[1]) * 0.62 + (last[0] - first[0]) * 0.78) * way || 1;
    for (let i = 0; i < near.length; i++) {
      const strength = share[i] as number;
      if (strength <= 0) continue;
      const off = ((near[i] as number) / (scale * unit)) * facing;
      const slope = off > 0 ? Math.exp(-off / 2.2) * 0.12 : -Math.exp(off / 2.7) * 0.24;
      light[i] = (light[i] as number) + slope * strength * ramp(7, 4.5, Math.abs(off));
      crack[i] = Math.max(crack[i] as number, strength * Math.exp(-(off * off) / 0.35));
    }
  }
  return { light, crack };
}
