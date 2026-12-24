import { describe, expect, it } from "vitest";
import { simulate, summarize, mean, bandFameRanks, type LineupResult } from "@/engine/eval/scoring-sim";
import { MAX_TOTAL } from "@/engine/eval/v2-scoring";

const LINEUPS = 20;
const res = simulate(LINEUPS, "scoring-sim-test");
const totals = (a: string): number[] => (res[a] as LineupResult[]).map((r) => r.total);

describe("scoring simulation (20 seeded practice lineups)", () => {
  it("is deterministic for a given seed", () => {
    const again = simulate(3, "scoring-sim-test", ["expert", "spammer"]);
    expect((again.expert as LineupResult[]).map((r) => r.total)).toEqual(totals("expert").slice(0, 3));
    expect((again.spammer as LineupResult[]).map((r) => r.total)).toEqual(totals("spammer").slice(0, 3));
  }, 120000);

  it("keeps every total whole, within bounds and graded", () => {
    for (const a of Object.keys(res)) {
      for (const r of res[a] as LineupResult[]) {
        expect(r.total).toBeGreaterThanOrEqual(0);
        expect(r.total).toBeLessThanOrEqual(MAX_TOTAL);
        expect(r.total % 10).toBe(0);
        expect(Number.isNaN(r.total)).toBe(false);
      }
    }
  });

  it("a passer scores exactly 0 and grades ROOKIE", () => {
    for (const r of res.passer as LineupResult[]) {
      expect(r.total).toBe(0);
      expect(r.grade).toBe("ROOKIE");
    }
  });

  it("the brute-force spammer never outscores the expert, and is far behind on average", () => {
    const sp = totals("spammer"), ex = totals("expert");
    const beats = sp.filter((s, i) => s > (ex[i] as number)).length;
    expect(beats / LINEUPS).toBeLessThanOrEqual(0.05);
    expect(mean(sp)).toBeLessThan(0.6 * mean(ex));
  });

  it("hint spamming is not an exploit: it stays below the unaided expert and avid players", () => {
    expect(mean(totals("hintSpammer"))).toBeLessThan(mean(totals("expert")));
    expect(mean(totals("hintSpammer"))).toBeLessThan(mean(totals("avid")));
  });

  it("the spammer always solves but only at the efficiency floor (no honest-looking grade)", () => {
    const s = summarize(res.spammer as LineupResult[]);
    expect(s.solveRateByRound.every((x) => x === 1)).toBe(true);
    expect(s.total.p90).toBeLessThan(1500 + 300);
    expect(s.grades.ROOKIE! + s.grades.STARTER!).toBeCloseTo(1, 5);
  });

  it("BASELINE (known exploit): brute force currently beats a casual player who gives up", () => {
    expect(mean(totals("spammer"))).toBeGreaterThan(mean(totals("casual")));
  });

  it("difficulty trends upward from round 1 to round 7", () => {
    const early = (xs: number[]): number => mean(xs.slice(0, 3));
    const late = (xs: number[]): number => mean(xs.slice(4, 7));
    const sp = summarize(res.spammer as LineupResult[]).guessesByRound;
    const ca = summarize(res.casual as LineupResult[]).solveRateByRound;
    expect(sp[0] as number).toBeLessThan(sp[6] as number);
    expect(early(sp)).toBeLessThan(late(sp));
    expect(early(ca)).toBeGreaterThan(late(ca));
    const fame = bandFameRanks().map((b) => mean(b));
    expect(fame[0] as number).toBeLessThan(fame[3] as number);
    expect(fame[3] as number).toBeLessThan(fame[6] as number);
  });

  it("round 7 is solvable by a sensible player in a reasonable number of guesses", () => {
    for (const a of ["expert", "avid"]) {
      const finals = (res[a] as LineupResult[]).map((r) => r.rounds[6]!);
      expect(finals.filter((r) => r.solved).length / LINEUPS).toBeGreaterThanOrEqual(0.9);
      const guesses = finals.filter((r) => r.solved).map((r) => r.guesses).sort((x, y) => x - y);
      expect(guesses[Math.floor(guesses.length / 2)] as number).toBeLessThanOrEqual(25);
    }
  });

  it("an engaged player lands mid-table, not at either extreme", () => {
    const ex = summarize(res.expert as LineupResult[]);
    expect(ex.total.median).toBeGreaterThan(1500);
    expect(ex.total.median).toBeLessThan(4000);
    expect(ex.grades["HALL OF FAME"]).toBe(0);
  });
});
