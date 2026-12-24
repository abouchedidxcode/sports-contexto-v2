import { describe, expect, it } from "vitest";
import { boundsOf, circled, crossOut, cutShapeOf, scrap, sheet, tape, tearAlong, turnOf, underline, zigzag } from "@/collage/draw";
import type { Point } from "@/collage/draw";

const inside = (points: readonly Point[], width: number, height: number, slack = 0.8): boolean =>
  points.every(([x, y]) => x >= -slack && y >= -slack && x <= width + slack && y <= height + slack);

describe("torn and cut paper", () => {
  it("gives the same sheet for the same seed and another one for another seed", () => {
    const options = { width: 320, height: 110, seed: "clue" } as const;
    expect(sheet(options).path).toBe(sheet(options).path);
    expect(sheet(options).facePath).toBe(sheet(options).facePath);
    expect(sheet({ ...options, seed: "hint" }).path).not.toBe(sheet(options).path);
  });

  it("stays inside its box at every size, so text placed in it never hangs over", () => {
    for (const [width, height] of [[44, 24], [90, 40], [340, 120], [1440, 300]] as const) {
      for (let seed = 0; seed < 12; seed++) {
        const paper = sheet({ width, height, seed });
        expect(inside(paper.points, width, height)).toBe(true);
        expect(turnOf(paper.points)).toBeGreaterThan(0);
      }
    }
  });

  it("pairs every point of the edge with a point of the print, and only torn edges show a core", () => {
    const paper = sheet({ width: 300, height: 100, seed: 4, edges: { top: "torn", bottom: "straight" } });
    expect(paper.face).toHaveLength(paper.points.length);
    expect(paper.rim).toHaveLength(paper.points.length);
    paper.points.forEach((point, i) => { if (paper.rim[i] === null) return; expect(Math.hypot(point[0] - (paper.face[i] as Point)[0], point[1] - (paper.face[i] as Point)[1])).toBeGreaterThan(0); });
    expect(paper.points.filter(([, y]) => y > 99.9).length).toBeGreaterThan(0);
  });

  it("keeps details the same size in world units", () => {
    const big = sheet({ width: 400, height: 200, seed: 9 });
    const world = sheet({ width: 4, height: 2, seed: 9, unit: 0.01 });
    expect(world.points).toHaveLength(big.points.length);
    const [a, b] = [big.points[50] as Point, world.points[50] as Point];
    expect(b[0] * 100).toBeCloseTo(a[0], 4);
    expect(cutShapeOf(world.points, 4, 2).outline.every(([x, y]) => x > -0.01 && y > -0.01 && x < 1.01 && y < 1.01)).toBe(true);
  });

  it("rips polygons and open lines", () => {
    expect(scrap([[0, 0], [100, 0], [100, 40], [60, 40], [60, 80], [0, 80]], ["torn"], { seed: 2 }).points.length).toBeGreaterThan(100);
    const line = tearAlong([[0, 0], [100, 20], [220, 0]], "band", { depth: 6, lip: 3 });
    expect(line.points).toHaveLength(line.face.length);
  });
});

describe("tape", () => {
  it("has ragged ends and at least one ridge", () => {
    const strip = tape({ length: 90, seed: 3 });
    expect(strip.ridges.length).toBeGreaterThan(0);
    expect(inside(strip.points, 90, 24)).toBe(true);
    expect(tape({ length: 90, seed: 3 }).path).toBe(strip.path);
  });
});

describe("strokes", () => {
  it("draw themselves from nothing to the finished path", () => {
    const mark = circled(150, 60, { seed: 3 });
    expect(mark.at(0)).toBe("");
    expect(mark.at(1)).toBe(mark.path);
    const reach = [0.2, 0.5, 0.8, 1].map((share) => mark.outlinesAt(share).reduce((sum, outline) => sum + Math.abs(turnOf(outline)), 0));
    expect([...reach].sort((a, b) => a - b)).toEqual(reach);
    expect(mark.seconds).toBeGreaterThan(0.2);
    expect(mark.seconds).toBeLessThan(2.5);
  });

  it("fill the size they were asked for", () => {
    for (const mark of [underline(160, { seed: 1 }), crossOut(120, 30, { seed: 2 }), zigzag(170, 150, { seed: 3 })]) {
      const box = boundsOf(...mark.outlines);
      expect(box.width).toBeGreaterThan(100);
      expect(box.width).toBeLessThan(200);
    }
  });

  it("have a tip that ends where the line ends", () => {
    const mark = underline(200, { seed: 8 });
    expect(mark.tip(0).x).toBeLessThan(20);
    expect(mark.tip(1).x).toBeGreaterThan(180);
  });
});
