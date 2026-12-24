import { arm, leg, plant, swing, type Foot, type Hand } from "../goals";
import type { Recipe } from "../recipe";
import { rest } from "./rest";

/** Legs that have somewhere to be. */

const fist = { shape: "fist" } as const;

/**
 * Runs at us and a little to the right of the picture. Two strides in eight drawings: the foot lands under the knee, pushes off behind the hip, the
 * heel comes up to the shorts and the knee goes first. Who shows it moves the floor.
 */
export const run: Recipe = {
  name: "run", steps: 8, loop: true, still: 3,
  write(page) {
    page.head(34);
    const side = (from: number, foot: "footL" | "footR", hand: "L" | "R"): void => {
      const legs: readonly (readonly [number, Foot])[] = [
        [0, plant(0.1, 0.34, 2, -14)], [1, plant(0.09, 0.02, 2)], [2, plant(0.08, -0.36, 2, 34)], [3, leg(swing(-26, 3), swing(-66, 2), 44)],
        [4, leg(swing(2, 4), swing(-92, 2), 34)], [5, leg(swing(44, 6), swing(-58, 2), 18)], [6, leg(swing(68, 6), swing(-20, 3), 8)], [7, leg(swing(52, 5), swing(10, 3), 2)],
      ];
      for (const [step, foot_] of legs) page.key((from + step) % 8, { [foot]: foot_ }, "even");
      /* The arm on this side does the opposite of the leg. */
      const arms: readonly (readonly [number, Hand])[] = [
        [0, arm(swing(-46, 16), swing(34, 4), fist)], [2, arm(swing(-8, 16), swing(78, -6), fist)], [4, arm(swing(38, 12), swing(124, -16), fist)], [6, arm(swing(2, 16), swing(88, -6), fist)],
      ];
      for (const [step, way] of arms) page.key((from + step) % 8, { [hand]: way }, "both");
    };
    side(0, "footL", "L");
    side(4, "footR", "R");
    for (const [at, way] of [[0, 1], [4, -1]] as const) {
      page.key(at, { hips: [0, 0.9, 0], lift: 0, pelvis: [34 - way * 9, 10, way * 3], chest: [24 + way * 13, 15, -way * 3], head: [10, -2, 0] }, "both");
      page.key(at + 1, { hips: [0, 0.86, 0] }, "both");
      page.key(at + 3, { hips: [0, 1, 0], lift: 0.07 }, "out");
    }
  },
};

/** Low, wide, arms out, and always between somebody and the hoop: two quick steps one way, two back. */
export const slide = rest("slide", (page) => {
  const [wide, low] = [0.54, 0.66];
  const guard = (up: number): Hand => arm([0.86, -0.5 + up, 0.25], [0.82, -0.1 + up, 0.55], { shape: "open", palm: [0.1, 0.2, 1] });
  const at = (x: number, step: number, way: number): void => {
    page.key(step, { hips: [x, low, -0.09], pelvis: [way * 8, 24, way * 2], chest: [way * 14, 29, way * 5], head: [way * 5, -2, way * 3], L: guard(way > 0 ? 0.35 : 0), R: guard(way < 0 ? 0.35 : 0) }, "both");
  };
  const foot = (name: "footL" | "footR", x: number, step: number, heel = 0): void => { page.key(step, { [name]: plant(name === "footL" ? wide + x : wide - x, 0.02, 34, heel) }, "both"); };
  const lead = (way: 1 | -1): readonly ["footL" | "footR", "footL" | "footR"] => (way > 0 ? ["footL", "footR"] : ["footR", "footL"]);
  at(0, 0, 1);
  foot("footL", 0, 0);
  foot("footR", 0, 0);
  let x = 0;
  let step = 0;
  for (const way of [1, 1, -1, -1, -1, -1, 1, 1] as const) {
    /* The far foot pushes, the near one reaches, the far one follows. They never touch. */
    const [near, far] = lead(way);
    page.stay(step + 1, near, 0);
    foot(near, x + way * 0.2, step + 4);
    at(x + way * 0.1, step + 4, way);
    page.stay(step + 5, far, 26);
    x += way * 0.2;
    foot(far, x, step + 8);
    at(x, step + 8, way);
    page.nudge(step + 6, { hips: [0, 0.03, 0] }, "both");
    page.stay(step + 9, near, 0);
    step += 12;
    if (step < 96) { page.hold(step - 4, step); }
  }
  page.back(96, 0);
});
