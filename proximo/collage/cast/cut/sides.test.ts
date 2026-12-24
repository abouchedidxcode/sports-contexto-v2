import { describe, expect, it } from "vitest";
import { sidesOf, wayAround } from "./sides";

const body = [[-0.5, 0], [0.5, 0], [0.5, 1.6], [-0.5, 1.6]] as const;
const head = [[-0.3, 1.5], [0.3, 1.5], [0.3, 2.3], [-0.3, 2.3]] as const;

describe("the way around a cut-out", () => {
  it("joins body and head into one edge", () => {
    const sides = sidesOf([body, head]);
    expect(sides.top).toBe(2.3);
    expect(sides.bottom).toBe(0);
    expect(sides.left[0]?.[0]).toBeCloseTo(-0.3);
    expect(sides.left[sides.left.length - 1]?.[0]).toBeCloseTo(-0.5);
    for (const [i, [x]] of sides.left.entries()) expect(x).toBeLessThan((sides.right[i] as readonly [number, number])[0]);
  });
  it("leads the scissors up one side and down the other", () => {
    const way = wayAround(sidesOf([body, head]));
    expect(way(0).x).toBeCloseTo(-0.5);
    expect(way(0.2).turn).toBeCloseTo(Math.PI / 2, 1);
    expect(way(0.5).y).toBeGreaterThan(2);
    expect(way(1).x).toBeCloseTo(0.5);
    expect(way(0.85).turn).toBeCloseTo(-Math.PI / 2, 1);
  });
  it("answers for nothing at all", () => {
    expect(sidesOf([]).left).toEqual([]);
    expect(wayAround(sidesOf([]))(0.4).x).toBe(0);
  });
});
