import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../contract";
import { firstPipe, layLimb } from "./limb";
import { GRID, MOST_RINGS, patchIndex } from "./patches";
import { Rails } from "./rails";
import { dot } from "./vector";

interface Ring { middle: Vec3; right: Vec3; along: number }
const RINGS = GRID.armL[0];

/** An arm that hangs down and folds by `bend` degrees, the front of the forearm turned by `twist` against the upper arm. */
function arm(bend: number, twist: number): Ring[] {
  const rails = new Rails();
  const [fold, turn] = [(bend * Math.PI) / 180, (twist * Math.PI) / 180];
  const elbow: Vec3 = [0, -0.4, 0];
  layLimb(rails, "armL", RINGS, {
    root: [0, 0, 0], middle: elbow, end: [0, -0.4 - 0.4 * Math.cos(fold), 0.4 * Math.sin(fold)], fronts: [[0, 0, 1], [Math.sin(turn), 0, Math.cos(turn)]],
    guess: [0.09, 0.07, 0.06, 0.06, 0.04], from: 0, cap: true, over: 0.04,
  });
  return Array.from({ length: RINGS }, (_, index) => {
    const at = (patchIndex("armL") * MOST_RINGS + index) * 16;
    const three = (from: number): Vec3 => [rails.data[from] as number, rails.data[from + 1] as number, rails.data[from + 2] as number];
    return { middle: three(at), right: three(at + 4), along: rails.data[at + 11] as number };
  });
}

describe("limbs", () => {
  it("fill every ring they were given with numbers", () => {
    for (const bend of [0, 90, 170]) for (const { middle, right, along } of arm(bend, 0)) expect([...middle, ...right, along].every(Number.isFinite)).toBe(true);
  });

  it("never turn the sheet over between two rings, or the band between them collapses", () => {
    for (const bend of [0, 60, 120, 165]) for (const twist of [0, 80, 100, 179]) {
      const rings = arm(bend, twist);
      const split = firstPipe(RINGS, true);
      for (const pipe of [rings.slice(0, split), rings.slice(split)]) {
        pipe.slice(1).forEach(({ right }, index) => expect(dot(right, (pipe[index] as Ring).right), `${bend} ${twist}`).toBeGreaterThan(0));
      }
    }
  });

  it("overlap at the hinge, so that no fold opens a gap", () => {
    const rings = arm(150, 0);
    const near = rings.filter(({ middle }) => Math.hypot(middle[0], middle[1] + 0.4, middle[2]) < 1e-6);
    expect(near.length).toBeGreaterThanOrEqual(10);
  });
});
