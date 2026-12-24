import { describe, expect, it } from "vitest";
import { stakesFor } from "@/lib/client/stakes";
import { PLAYER_MAX } from "@/engine/scoring";

describe("stakes (shot clock, D45)", () => {
  it("is worth the full swish before any clock hint, and shows the next tier", () => {
    const s = stakesFor(0, 0);
    expect(s.worthNow).toBe(PLAYER_MAX);
    expect(s.tier.label).toBe("SWISH");
    expect(s.afterNextHint).toBe(130);
    expect(s.hintsLeft).toBe(4);
    expect(s.nowFrac).toBe(1);
  });
  it("round 1's free era line counts as revealed but not as a clock hint", () => {
    const s = stakesFor(0, 1);
    expect(s.worthNow).toBe(220);
    expect(s.hintsLeft).toBe(3);
  });
  it("has no next tier once every hint is showing", () => {
    const s = stakesFor(4, 4);
    expect(s.worthNow).toBe(40);
    expect(s.afterNextHint).toBeNull();
    expect(s.hintsLeft).toBe(0);
  });
});
