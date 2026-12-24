import { describe, expect, it } from "vitest";
import { buildView, gradeHistogram, toCounters, toMisses } from "@/lib/admin/view";
import { daysBack, parseRange, previousMonth } from "@/lib/server/adminData";
import { parseRoadmap } from "@/lib/server/roadmap";

describe("admin view model", () => {
  it("parses flat Redis replies", () => {
    expect(toCounters(["start:daily", "5", "x", "oops", "share:daily", 2])).toEqual({ "start:daily": 5, "share:daily": 2 });
    expect(toCounters(null)).toEqual({});
    expect(toMisses(["giannis", "4", "kd", "2"])).toEqual([{ term: "giannis", count: 4 }, { term: "kd", count: 2 }]);
  });

  it("computes rates, funnel, averages and sources", () => {
    const view = buildView([
      { date: "2026-11-19", counters: { "start:daily": 10, "complete:daily": 4, "share:daily": 1 } },
      { date: "2026-11-20", counters: { "start:daily": 10, "complete:daily": 6, "start:practice": 3, "cleared:daily:1": 8, "passed:daily:1": 2, "cleared:daily:2": 4, "passed:daily:2": 1, "guesses_sum:daily:1": 24, "guesses_n:daily:1": 8, "hint:daily:1": 5, "src:reddit": 3 } },
    ]);
    expect(view.totals).toMatchObject({ starts: 20, completes: 10, rate: 0.5, shares: 1, practiceStarts: 3 });
    expect(view.days[0]?.rate).toBe(0.4);
    expect(view.funnel[0]).toMatchObject({ reached: 10, clearRate: 0.8, retained: 1 });
    expect(view.funnel[1]).toMatchObject({ reached: 5, retained: 0.5 });
    expect(view.funnel[2]).toMatchObject({ reached: 0, clearRate: null });
    expect(view.rounds[0]).toMatchObject({ avgGuesses: 3, hintUses: 5 });
    expect(view.rounds[1]?.avgGuesses).toBeNull();
    expect(view.sources).toEqual([{ name: "reddit", count: 3 }]);
    expect(view.hasData).toBe(true);
  });

  it("reports no data for empty hashes without dividing by zero", () => {
    const view = buildView([{ date: "2026-11-20", counters: {} }]);
    expect(view.hasData).toBe(false);
    expect(view.totals.rate).toBeNull();
    expect(view.days[0]?.rate).toBeNull();
  });

  it("maps shot-clock score buckets onto the bands and ignores v2 counters", () => {
    const grades = gradeHistogram({ "k:daily:4": 2, "k:daily:6": 3, "k:daily:8": 1, "k:daily:10": 4, "k:daily:15": 5, "k:practice:9": 9, "clock:daily:10": 7, "score:daily:15": 50 });
    expect(Object.fromEntries(grades.map((grade) => [grade.name, grade.count]))).toEqual({
      BENCH: 0, ROTATION: 2, STARTER: 3, "ALL-STAR": 1, "THOUSAND CLUB": 4, MVP: 5,
    });
    expect(grades[0]?.name).toBe("BENCH");
    expect(grades.reduce((sum, grade) => sum + (grade.share ?? 0), 0)).toBeCloseTo(1);
  });
});

describe("admin helpers", () => {
  it("builds day ranges and months", () => {
    expect(daysBack("2026-03-02", 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
    expect(previousMonth("2026-01")).toBe("2025-12");
    expect(previousMonth("2026-11")).toBe("2026-10");
    expect(parseRange("14")).toBe(14);
    expect(parseRange("99")).toBe(7);
    expect(parseRange(undefined)).toBe(7);
  });
  it("drops malformed roadmap entries", () => {
    expect(parseRoadmap([{ name: "Now", items: [{ title: "A", note: "n", tag: "t" }, { note: "no title" }, 3] }, { name: 4 }, null])).toEqual([{ name: "Now", items: [{ title: "A", note: "n", tag: "t" }] }]);
    expect(parseRoadmap("nope")).toEqual([]);
  });
});
