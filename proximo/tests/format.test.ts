import { describe, expect, it } from "vitest";
import { formatPoints } from "@/lib/shared/format";

describe("formatPoints", () => {
  it("adds a thousands separator to run totals", () => {
    expect(formatPoints(0)).toBe("0");
    expect(formatPoints(220)).toBe("220");
    expect(formatPoints(1000)).toBe("1,000");
    expect(formatPoints(1540)).toBe("1,540");
  });
});
