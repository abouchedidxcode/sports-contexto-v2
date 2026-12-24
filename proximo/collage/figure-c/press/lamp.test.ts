import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../contract";
import { dot, unit } from "../solid/vector";
import { LAMP, lampFor } from "./lamp";

describe("lamp", () => {
  it("stays where it is for everybody who looks into it", () => {
    for (const front of [[0, 0, 1], [-0.5, 0, 0.8], [0.2, 0, 0.98]] as const) expect(lampFor(unit(front))).toEqual(LAMP);
  });

  it("comes along when somebody bends or turns away, so that a shirt never goes black", () => {
    for (const front of [[0.6, -0.3, 0.75], [0.2, -0.7, 0.7], [0.8, 0, 0.6]] as const) {
      const lamp = lampFor(unit(front));
      expect(dot(lamp, unit(front))).toBeCloseTo(0.36, 3);
      expect(Math.hypot(...lamp)).toBeCloseTo(1, 6);
      expect(lamp[2]).toBeGreaterThan(0);
    }
  });

  it("moves without a jump while somebody turns all the way round", () => {
    let last = lampFor([0, 0, 1]);
    for (let turn = 1; turn <= 360; turn++) {
      const angle = (turn * Math.PI) / 180;
      const front: Vec3 = [Math.sin(angle), 0, Math.cos(angle)];
      const lamp = lampFor(front);
      expect(dot(lamp, last)).toBeGreaterThan(0.995);
      last = lamp;
    }
  });
});
