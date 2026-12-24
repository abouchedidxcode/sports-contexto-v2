import { describe, expect, it } from "vitest";
import type { Point } from "../contract";
import { joinThroat } from "./throat";

const throat = { x: 100, y: 280, width: 80, face: 120, tilt: 0 };
const [width, height] = [200, 300];
const at = (x: number, y: number): Point => [x / width, y / height];

describe("the throat of a photo head", () => {
  it("loses its border where it meets the drawn neck", () => {
    const [left, right] = joinThroat([at(48, 294), at(152, 294)], width, height, throat) as [Point, Point];
    expect(left[0] * width).toBeCloseTo(100 - 40 * 0.965, 3);
    expect(right[0] * width).toBeCloseTo(100 + 40 * 0.965, 3);
    expect(left[1] * height).toBeLessThan(280);
  });
  it("leaves the face and long hair alone", () => {
    const outline = [at(20, 100), at(12, 270), at(190, 262)];
    expect(joinThroat(outline, width, height, throat)).toEqual(outline);
  });
  it("follows a head that leans", () => {
    const [point] = joinThroat([at(100, 296)], width, height, { ...throat, tilt: 0.2 }) as [Point];
    const along = (point[0] * width - 100) * Math.sin(0.2) - (point[1] * height - 280) * Math.cos(0.2);
    expect(along).toBeCloseTo(120 * 0.045, 3);
  });
});
