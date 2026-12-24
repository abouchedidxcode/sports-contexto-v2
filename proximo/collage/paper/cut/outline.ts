import type { CutShape, Point } from "../../contract/paper";
import { seeded, wander } from "../seed";

export type Side = "top" | "right" | "bottom" | "left";

/** A plain sheet: four straight cuts. */
export const RECTANGLE: readonly Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export interface RippedSheet {
  outline: Point[];
  /** For every point whether the side that starts there was ripped. */
  torn: boolean[];
}

/** A sheet with some sides ripped by hand. The line only wanders here, the ragged fibre is drawn by the print. */
export function rippedSheet(width: number, height: number, torn: readonly Side[], swing: number, seed: number): RippedSheet {
  const random = seeded(seed);
  const outline: Point[] = [];
  const flags: boolean[] = [];
  const sides: readonly Side[] = ["top", "right", "bottom", "left"];
  const inwards: Record<Side, Point> = { top: [0, 1], right: [-1, 0], bottom: [0, -1], left: [1, 0] };
  sides.forEach((side, index) => {
    const from = RECTANGLE[index] as Point;
    const to = RECTANGLE[(index + 1) % 4] as Point;
    if (!torn.includes(side)) { outline.push(from); flags.push(false); return; }
    const flat = side === "top" || side === "bottom";
    const [length, depth] = flat ? [width, height] : [height, width];
    const steps = Math.min(28, Math.max(4, Math.round(length / (swing * 2.4))));
    const [slow, quick] = [wander(random() * 1e9), wander(random() * 1e9)];
    const inward = inwards[side];
    const before = sides[(index + 3) % 4] as Side;
    /* Corners never survive a rip on both sides: they come off round. */
    const round = torn.includes(before) ? swing * (0.7 + random() * 0.6) : 0;
    for (let i = 0; i < steps; i++) {
      const share = i / steps;
      const along = (share * length) / swing;
      const into = ((slow(along / 9) * 0.5 + 0.5) * 0.75 + (quick(along / 3) * 0.5 + 0.5) * 0.25) * (swing / depth);
      if (i === 0 && round) { const [ax, ay] = inwards[before]; outline.push([from[0] + (inward[0] + ax) * (round / width), from[1] + (inward[1] + ay) * (round / height)]); flags.push(true); continue; }
      outline.push([from[0] + (to[0] - from[0]) * share + inward[0] * into, from[1] + (to[1] - from[1]) * share + inward[1] * into]);
      flags.push(true);
    }
  });
  return { outline, torn: flags };
}

/** Both short ends of a strip of tape, cut by the teeth of the roll. */
export function tapeShape(width: number, height: number, seed: number): CutShape {
  const random = seeded(seed);
  const teeth = 7;
  const depth = (height * 0.09) / width;
  const points: Point[] = [[0.01, 0]];
  points.push([1 - 0.01, 0]);
  for (let i = 1; i < teeth * 2; i++) points.push([i % 2 ? 1 - random() * depth * 0.3 : 1 - depth * (0.8 + random() * 0.5), i / (teeth * 2)]);
  points.push([1 - 0.01, 1], [0.01, 1]);
  for (let i = teeth * 2 - 1; i > 0; i--) points.push([i % 2 ? random() * depth * 0.3 : depth * (0.8 + random() * 0.5), i / (teeth * 2)]);
  return { aspect: width / height, outline: points };
}

/** A few straight snips around a rectangle, so nothing made by hand has a perfect corner. */
export function snipped(crooked: number, seed: number): Point[] {
  const random = seeded(seed);
  const off = (): number => random() * crooked;
  return [[off(), off()], [0.5 + (random() - 0.5) * 0.3, off() * 0.6], [1 - off(), off()], [1 - off() * 0.6, 0.5 + (random() - 0.5) * 0.3], [1 - off(), 1 - off()], [0.5 + (random() - 0.5) * 0.3, 1 - off() * 0.6], [off(), 1 - off()], [off() * 0.6, 0.5 + (random() - 0.5) * 0.3]];
}
