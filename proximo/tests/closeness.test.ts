import { describe, expect, it } from "vitest";
import { zoneFor } from "@/engine/ranking";
import { METER_STEPS, closenessLabel, closenessSteps, zoneCeiling } from "@/lib/shared/closeness";
import { ZONES } from "@/lib/shared/types";

describe("closeness display", () => {
  it("every zone ceiling is the last rank that engine/ranking.ts still puts in that zone", () => {
    for (const zone of ZONES) {
      const ceiling = zoneCeiling(zone);
      if (ceiling === null) continue;
      expect(zoneFor(ceiling), `rank ${ceiling}`).toBe(zone);
      expect(zoneFor(ceiling + 1), `rank ${ceiling + 1}`).not.toBe(zone);
    }
  });

  it("labels a rank by the group of closest players it sits inside, never by the pool size", () => {
    expect(closenessLabel(zoneFor(25))).toBe("Top 40");
    expect(closenessLabel(zoneFor(4))).toBe("Top 5");
    expect(closenessLabel(zoneFor(337))).toBe("Top 400");
    expect(closenessLabel(zoneFor(1809))).toBe("Outside the top 400");
    expect(closenessLabel("target")).toBe("The mystery player");
  });

  it("lights more steps the closer the zone, and fills the meter for the answer", () => {
    expect(closenessSteps("far")).toBe(1);
    expect(closenessSteps("midrange")).toBe(4);
    expect(closenessSteps("rim")).toBe(METER_STEPS);
    expect(closenessSteps("target")).toBe(METER_STEPS);
    const steps = ZONES.filter((zone) => zone !== "target").map(closenessSteps);
    expect([...steps].sort((a, b) => a - b).reverse()).toEqual(steps);
  });
});
