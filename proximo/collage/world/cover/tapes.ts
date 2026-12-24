import type { Point } from "../../contract";
import { tape } from "../../draw";
import type { Look, Pen } from "../pen/pen";
import type { CoverPlan } from "./places";
import { SWING } from "./stance";

const MASKING = "#dccfae";

/** A strip of masking tape that somebody tore off by hand. */
export function strap(pen: Pen, [x, y]: Point, turn: number, length: number, width: number, seed: number, lift: number, look: Partial<Look> = {}): void {
  const strip = tape({ length, width, seed, unit: 0.02, ends: "hand" });
  const ride = look.ride ? { ride: look.ride } : {};
  pen.within(x, y, turn, 1, () => {
    pen.within(-length / 2 + 0.05, -width / 2 + 0.07, 0, 1, () => pen.fill(strip.points, { stuff: "veil", shade: 0.34, lift, ...ride }));
    pen.within(-length / 2, -width / 2, 0, 1, () => pen.fill(strip.points, { ink: MASKING, stuff: "tape", lift: lift + 0.012, ...look }));
  });
}

/** How high the two rows lie on the page, the one behind first. */
export const HEIGHTS = { back: 0.07, front: 0.3 } as const;
export const heightOf = (row: number): number => (row ? HEIGHTS.back : HEIGHTS.front);

/** Every pair of hands is held together with a strip of tape that goes up and down with them. */
export function drawTapes(pen: Pen, { joints }: CoverPlan): void {
  for (const back of [true, false]) for (const { x, y, size, row, after, turn } of joints) {
    if ((row > 0) !== back) continue;
    strap(pen, [x, y], turn, size * 0.54, size * 0.2, after + 3, heightOf(row) + 0.04, { ride: () => ["wave", after, size * SWING, 0] });
  }
}
