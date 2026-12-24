import { describe, expect, it } from "vitest";
import type { CutShape, Point } from "@/collage/contract/paper";
import { cutSheet, FRONT, LIP } from "@/collage/paper/cut/cutter";
import type { Cut, CutSize } from "@/collage/paper/cut/cutter";
import { RECTANGLE, rippedSheet, snipped, tapeShape } from "@/collage/paper/cut/outline";

const STAR: CutShape = { aspect: 0.8, outline: [[0.5, 0], [0.62, 0.36], [1, 0.4], [0.7, 0.62], [0.8, 1], [0.5, 0.78], [0.2, 1], [0.3, 0.62], [0, 0.4], [0.38, 0.36]] };
const FRAME: CutShape = { aspect: 1, outline: RECTANGLE, holes: [[[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]]] };
const size = (extra: Partial<CutSize> = {}): CutSize => ({ width: 1, height: 1, origin: [0.5, 1], thickness: 0.045, flex: 0, bevel: 0.022, ...extra });

const areaOf = (points: readonly Point[]): number => Math.abs(points.reduce((sum, [x, y], i) => { const [nextX, nextY] = points[(i + 1) % points.length] as Point; return sum + x * nextY - nextX * y; }, 0)) / 2;
/** Area of the front faces as seen from straight ahead. Upside-down triangles count against it. */
function seenArea(cut: Cut): number {
  let sum = 0;
  for (let at = 0; at < cut.front; at += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 3, 4, 6, 7].map((i) => cut.position[at * 3 + i] as number) as [number, number, number, number, number, number];
    sum += ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return sum;
}

describe("cutting paper", () => {
  it("covers exactly the shape that was drawn, seen from the front", () => {
    expect(seenArea(cutSheet(STAR, size({ width: 0.8 })))).toBeCloseTo(areaOf(STAR.outline) * 0.8, 4);
    expect(seenArea(cutSheet(FRAME, size()))).toBeCloseTo(1 - 0.16, 4);
  });

  it("keeps the shape when the sheet gets rows and columns to bend in", () => {
    const flat = seenArea(cutSheet(STAR, size({ width: 0.8 })));
    const flexible = cutSheet(STAR, size({ width: 0.8, flex: 6 }));
    expect(seenArea(flexible)).toBeCloseTo(flat, 4);
    expect(flexible.count).toBeLessThan(6000);
  });

  it("lays the picture straight on the paper", () => {
    const cut = cutSheet(STAR, size({ width: 0.8, height: 1, origin: [0.5, 1] }));
    for (let i = 0; i < cut.count; i++) {
      expect(cut.uv[i * 2]).toBeCloseTo((cut.position[i * 3] as number) / 0.8 + 0.5, 4);
      expect(cut.uv[i * 2 + 1]).toBeCloseTo(cut.position[i * 3 + 1] as number, 4);
    }
  });

  it("gives every ripped side its fibre and leaves no coloured point where it meets a cut side", () => {
    const { outline, torn } = rippedSheet(2, 1, ["left"], 0.06, 5);
    const fibre = 0.05;
    const cut = cutSheet({ aspect: 2, outline }, size({ width: 2, thickness: 0.014, bevel: 0.007, fibre, lift: 0.02, torn: (index) => torn[index] === true }));
    let fringe = 0;
    for (let i = 0; i < cut.front; i++) {
      const [face, far] = [cut.rim[i * 2] as number, cut.rim[i * 2 + 1] as number];
      if (far < 0) { fringe++; expect(face).toBe(LIP); }
      /* Nothing printed reaches out over the line of the rip. */
      if (face === FRONT) expect(cut.position[i * 3]).toBeGreaterThan(-1 - 1e-6);
    }
    expect(fringe).toBeGreaterThan(8);
  });

  it("makes the same sheet from the same seed and another one from another seed", () => {
    const sides = ["top", "right", "bottom", "left"] as const;
    expect(rippedSheet(1, 1, sides, 0.05, 9)).toEqual(rippedSheet(1, 1, sides, 0.05, 9));
    expect(rippedSheet(1, 1, sides, 0.05, 9)).not.toEqual(rippedSheet(1, 1, sides, 0.05, 10));
    expect(snipped(0.07, 3)).toEqual(snipped(0.07, 3));
  });

  it("keeps tape and snipped letters inside their picture", () => {
    for (let seed = 1; seed < 40; seed++) for (const [x, y] of [...tapeShape(0.4, 0.13, seed).outline, ...snipped(0.1, seed)]) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(1);
    }
  });
});
