import type { CutShape, Point } from "../../contract/paper";
import { seeded, wander } from "../seed";

export type Side = "top" | "right" | "bottom" | "left";

/** A plain sheet: four straight cuts. */
export const RECTANGLE: readonly Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export interface RipSize {
  /** Depth of the big, slow wandering of the rip, in world units. */
  swing: number;
  /** Depth of the small ragged bites, in world units. */
  bite: number;
  /** Distance between points along the rip, in world units. */
  pitch: number;
}

/** A sheet with some sides ripped by hand. Points stay inside the unit square, so the print never runs out of paper. */
export function rippedSheet(width: number, height: number, torn: readonly Side[], size: RipSize, seed: number): Point[] {
  const random = seeded(seed);
  const points: Point[] = [];
  const corners: readonly Point[] = RECTANGLE;
  const sides: readonly Side[] = ["top", "right", "bottom", "left"];
  sides.forEach((side, index) => {
    const from = corners[index] as Point;
    const to = corners[(index + 1) % 4] as Point;
    if (!torn.includes(side)) { points.push(from); return; }
    const length = side === "top" || side === "bottom" ? width : height;
    const depthUnit = side === "top" || side === "bottom" ? height : width;
    const steps = Math.max(6, Math.round(length / size.pitch));
    const swing = wander(random() * 1e9);
    const bite = wander(random() * 1e9);
    const inward: Point = side === "top" ? [0, 1] : side === "right" ? [-1, 0] : side === "bottom" ? [0, -1] : [1, 0];
    for (let i = 0; i < steps; i++) {
      const share = i / steps;
      const along = share * length;
      const slow = (swing(along / (size.swing * 7)) * 0.5 + 0.5) * size.swing;
      const fast = (bite(along / (size.pitch * 1.7)) * 0.5 + 0.5) * size.bite;
      const depth = (slow + fast) / depthUnit;
      points.push([from[0] + (to[0] - from[0]) * share + inward[0] * depth, from[1] + (to[1] - from[1]) * share + inward[1] * depth]);
    }
  });
  return points;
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
