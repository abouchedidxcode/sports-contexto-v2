import type { Point } from "../../draw";
import type { Pen } from "../press/plates";
import { box, wobble } from "./shapes";

/** The tapered tower and the wedge it stands on, seen three quarters: a front, and a narrow side in the shade on the left. */
export interface StandPlan { tower: readonly Point[]; base: readonly Point[]; drawTower(pen: Pen): void; drawBase(pen: Pen): void }

const FOOT = 0.5;
const HEAD = 2.86;
/** Half the width of the tower at a height, without its black edge. */
const wide = (y: number, slim: number): number => (0.262 - (y - FOOT) * 0.052) * slim;

export function standFor(slim: number, foot: number): StandPlan {
  const at = (side: number, y: number, more: number): Point => [side * (wide(y, slim) + more), y];
  const tower = wobble([at(-1, HEAD, 0.066), at(1, HEAD, 0.064), at(1, 1.7, 0.074), at(1, FOOT - 0.02, 0.08), at(-1, FOOT - 0.02, 0.084), at(-1, 1.62, 0.07)], 0.007, `tower-${slim}`);
  const [w, low] = [0.45 * foot, 0.045];
  const base = wobble([[-w - 0.1, 0.0], [-w - 0.108, 0.3], [-w + 0.07, 0.732], [-w + 0.165, 0.735], [-w + 0.17, 0.655], [w - 0.09, 0.65], [w + 0.048, 0.26], [w + 0.056, 0.0]], 0.006, `base-${foot}`);
  return {
    tower, base,
    drawTower(pen) {
      const front: Point[] = [at(-1, HEAD, 0), at(1, HEAD, 0), at(1, FOOT + 0.03, 0), at(-1, FOOT + 0.03, 0)];
      const turn = (y: number): Point => [-wide(y, slim) * 0.56, y];
      pen.fill("ink", box(-1, 0, 1, 3));
      pen.wipe("ink", front);
      pen.fill("spot2", box(-1, 0, 1, 3));
      /* Darker the higher it goes, and darkest on the side that looks away from the light. */
      pen.dots(front, [0, 2.3], [0, 0.72], 0.6, 0.12);
      pen.dots([at(-1, HEAD, 0), turn(HEAD), turn(FOOT), at(-1, FOOT, 0)], [0, 2.2], [0, 0.5], 0.42, 0.26);
      pen.clear([[wide(HEAD, slim) * 0.62, HEAD], at(1, HEAD, 0), at(1, FOOT, 0), [wide(FOOT, slim) * 0.76, FOOT]]);
      pen.dots([[wide(HEAD, slim) * 0.62, HEAD], at(1, HEAD, 0), at(1, FOOT, 0), [wide(FOOT, slim) * 0.76, FOOT]], [0, 2.2], [0, 1.0], 0.3, 0);
      pen.line([turn(2.7), turn(1.5), turn(FOOT + 0.06)], 0.012, { nib: "brush", dry: 0.8, seed: "turn" });
      pen.line([[wide(1.5, slim) * 0.8, 1.55], [wide(0.8, slim) * 0.82, 0.8]], 0.01, { plate: "spot2", wipe: true, nib: "brush", dry: 0.95, seed: "gleam" });
      for (const side of [-1, 1]) {
        const edge: Point[] = [at(side, HEAD - 0.1, 0.05), at(side, 1.7, 0.056), at(side, FOOT + 0.06, 0.061)];
        const feel = { dry: 0.62, seed: `edge${side}`, shake: 1.4 };
        pen.line(edge, 0.02, { ...feel, plate: "ink", wipe: true });
        pen.line(edge, 0.022, { ...feel, plate: "spot2", wipe: true });
        pen.line(edge, 0.022, { ...feel, plate: "spot1" });
      }
    },
    drawBase(pen) {
      const front: Point[] = [[-w + 0.128, 0.61], [w - 0.13, 0.605], [w - 0.004, 0.25], [w + 0.002, low], [-w, low], [-w - 0.002, 0.25]];
      const side: Point[] = [[-w + 0.085, 0.7], [-w + 0.132, 0.7], [-w + 0.13, 0.64], [-w + 0.09, 0.6], [-w - 0.05, 0.25], [-w - 0.072, 0.3]];
      pen.fill("ink", box(-1, -0.2, 1, 1));
      pen.fill("spot2", box(-1, -0.2, 1, 1));
      pen.wipe("ink", front);
      pen.wipe("ink", side);
      pen.dots(front, [0, 0.62], [0, 0.05], 0.16, 0.34);
      pen.dots(side, [0, 0.7], [0, 0.25], 0.3, 0.55);
      pen.line([[-w + 0.14, 0.592], [w - 0.15, 0.588]], 0.011, { plate: "spot2", wipe: true, dry: 0.75, seed: "base-top" });
      const outer: [Point[], number][] = [[[[-w + 0.055, 0.7], [-w - 0.088, 0.31]], 0.02], [[[-w - 0.06, 0.013], [w + 0.03, 0.012]], 0.016], [[[w - 0.08, 0.62], [w + 0.036, 0.27]], 0.016]];
      outer.forEach(([line, width], i) => {
        const feel = { dry: 0.6, seed: `foot${i}`, shake: 1.3 };
        pen.line(line, width, { ...feel, plate: "ink", wipe: true });
        pen.line(line, width * 1.1, { ...feel, plate: "spot2", wipe: true });
        if (i > 0) pen.line(line, width * 1.1, { ...feel, plate: "spot1" });
      });
    },
  };
}
