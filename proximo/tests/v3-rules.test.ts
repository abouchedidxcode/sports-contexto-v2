import { describe, expect, it } from "vitest";
import { calledShotPoints, DEFAULT_CONFIG, fitPoints, fitTier, isOnFire, isWin, makePoints, nextStreak, recordName } from "@/engine/eval/v3/rules";
import { roundPoints } from "@/engine/eval/v2-scoring";
import { chainIds, playNight } from "@/engine/eval/v3/sim";
import { scoreNight } from "@/engine/eval/v3/report";

describe("v3 rules (proposal)", () => {
  it("tiers fits by fame rank, deepest pays most, and caps scoring fits per game", () => {
    expect(fitTier(1).name).toBe("ASSIST");
    expect(fitTier(5000).points).toBeGreaterThan(fitTier(1).points);
    expect(fitPoints([1, 1, 1, 1, 1, 1, 1, 1])).toBe(fitTier(1).points * DEFAULT_CONFIG.fitCap);
    expect(fitPoints([])).toBe(0);
  });

  it("keeps today's make as the core and layers mode, heat and Money Ball on top", () => {
    expect(makePoints(1, 3, 0, { mode: "college", onFire: false })).toBe(roundPoints(1, "solved", 3, 0));
    expect(makePoints(1, 1, 0, { mode: "expert", onFire: true })).toBe(Math.round((400 * 1.25 * 1.25) / 10) * 10);
    expect(makePoints(7, 1, 0, { mode: "college", onFire: false })).toBe(2000);
    expect(calledShotPoints(3, "college")).toBe(600 + DEFAULT_CONFIG.calledShotBonus);
  });

  it("builds heat on consecutive improvements and resets on a flat guess or an expiry", () => {
    let streak = 0;
    for (let i = 0; i < 3; i++) streak = nextStreak(streak, "improved");
    expect(isOnFire(streak)).toBe(true);
    expect(nextStreak(streak, "flat")).toBe(0);
    expect(nextStreak(streak, "expired")).toBe(0);
  });

  it("counts a win as a make within par (paid hints count against par) or a Called Shot, never a pass", () => {
    expect(isWin(1, { kind: "made", guesses: 8, paidHints: 0 })).toBe(true);
    expect(isWin(1, { kind: "made", guesses: 9, paidHints: 0 })).toBe(false);
    expect(isWin(1, { kind: "made", guesses: 2, paidHints: 2 })).toBe(true);
    expect(isWin(1, { kind: "made", guesses: 3, paidHints: 2 })).toBe(false);
    expect(isWin(4, { kind: "called" })).toBe(true);
    expect(isWin(4, { kind: "passed" })).toBe(false);
    expect(recordName(7)).toBe("UNDEFEATED");
    expect(recordName(0)).not.toMatch(/wrong|invalid|failed|incorrect|game over/i);
  });
});

describe("v3 simulation (3 seeded chains)", () => {
  const chains = chainIds(3, "v3-test");
  it("is deterministic, whole-numbered, and respects the Called Shot cap", () => {
    for (const ids of chains) {
      const a = playNight("avid", ids, "seed");
      const b = playNight("avid", ids, "seed");
      expect(scoreNight(a, "college")).toEqual(scoreNight(b, "college"));
      expect(scoreNight(a, "college").total % 10).toBe(0);
      expect(a.calledShots).toBeLessThanOrEqual(DEFAULT_CONFIG.calledShotDailyCap);
      expect(scoreNight(playNight("passer", ids, "seed"), "college")).toEqual({ total: 0, make: 0, fit: 0, called: 0, wins: 0 });
    }
  }, 120000);
});
