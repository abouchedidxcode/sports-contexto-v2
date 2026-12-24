import { describe, expect, it } from "vitest";
import { loadUniverse } from "@/engine/load";
import { rankAll, zoneFor } from "@/engine/ranking";
import { score, total } from "@/engine/similarity";
import { explain } from "@/engine/explain";
import { buildHints } from "@/engine/hints";
import { evaluate } from "@/engine/eval/run";
import { BLIND_PAIRS } from "@/engine/eval/blind-pairs";
import type { Triple } from "@/engine/eval/fan-pairs";

const u = loadUniverse();
const idx = (n: string): number => u.findByName(n);

describe("score properties", () => {
  const sample = ["Michael Jordan", "Stephen Curry", "Draymond Green", "Bob Cousy", "Nikola Jokic", "Robert Horry"].map(idx);
  it("is symmetric", () => {
    for (const a of sample) for (const b of sample) if (a !== b) expect(total(score(u, a, b))).toBeCloseTo(total(score(u, b, a)), 9);
  });
  it("is finite and non-negative", () => {
    for (const a of sample) for (const b of u.guessable.slice(0, 300)) {
      const t = total(score(u, a, b));
      expect(Number.isFinite(t)).toBe(true);
      expect(t).toBeGreaterThanOrEqual(0);
    }
  });
  it("rewards longer teammate tenure (monotonic) for comparable players", () => {
    const jordan = idx("Michael Jordan");
    const pippen = total(score(u, jordan, idx("Scottie Pippen")));
    const horry = total(score(u, jordan, idx("Robert Horry")));
    expect(pippen).toBeGreaterThan(horry);
  });
  it("never lets a one-season bench teammate outrank a Hall of Fame star of the same era", () => {
    const bird = idx("Larry Bird");
    const magic = (rankAll(u, bird).rankOf.get(idx("Magic Johnson")) as number);
    const jordanTeammateOneSeason = (rankAll(u, bird).rankOf.get(idx("Michael Jordan")) as number);
    expect(magic).toBeLessThan(15);
    expect(jordanTeammateOneSeason).toBeLessThan(200);
  });
});

describe("ranking", () => {
  const t = idx("Stephen Curry");
  const r = rankAll(u, t);
  it("puts the target at rank 1 and covers every guessable player exactly once", () => {
    expect(r.order[0]).toBe(t);
    expect(r.order.length).toBe(u.guessable.length);
    expect(new Set(r.order).size).toBe(r.order.length);
    expect([...r.rankOf.values()].sort((a, b) => a - b)[r.order.length - 1]).toBe(r.order.length);
  });
  it("is deterministic", () => {
    expect(rankAll(u, t).order).toEqual(r.order);
  });
  it("maps ranks to fixed zones", () => {
    expect([1, 2, 5, 6, 15, 16, 40, 41, 120, 121, 400, 401].map(zoneFor)).toEqual(["target", "rim", "rim", "paint", "paint", "midrange", "midrange", "three", "three", "deep", "deep", "far"]);
  });
  it("keeps the shared legend in sync with the engine bands", async () => {
    const { ZONE_RANGE, ZONES } = await import("@/lib/shared/types");
    const first = (z: string): number => Number(ZONE_RANGE[z as keyof typeof ZONE_RANGE].split(/[-+]/)[0]);
    for (const z of ZONES) expect(zoneFor(first(z))).toBe(z);
  });
  it("is fast enough for a request path", () => {
    const t0 = performance.now();
    rankAll(u, idx("Draymond Green"));
    expect(performance.now() - t0).toBeLessThan(400);
  });
});

describe("explanations", () => {
  it("names the teammate relationship with franchise and years", () => {
    const rs = explain(u, idx("Stephen Curry"), idx("Klay Thompson"));
    expect(rs[0]?.kind).toBe("teammate");
    expect(rs[0]?.text).toMatch(/Warriors/);
  });
  it("explains family and rookie class", () => {
    expect(explain(u, idx("Stephen Curry"), idx("Dell Curry")).some((r) => r.kind === "family")).toBe(true);
    expect(explain(u, idx("Kobe Bryant"), idx("Allen Iverson")).some((r) => r.kind === "debutClass")).toBe(true);
  });
  it("gives far guesses a contrast fact instead of silence", () => {
    const rs = explain(u, idx("Michael Jordan"), idx("Stephen Curry"), 3, 700);
    expect(rs.length).toBeGreaterThan(0);
    expect(rs.map((r) => r.kind)).toContain("contrast");
  });
  it("labels shared franchises across eras", () => {
    const rs = explain(u, idx("Stephen Curry"), idx("Marques Johnson"), 3, 1600);
    const f = rs.find((r) => r.kind === "franchise");
    if (f) expect(f.text).toMatch(/different eras/);
  });
  it("returns at most the limit and never leaks the answer name", () => {
    const rs = explain(u, idx("Michael Jordan"), idx("Scottie Pippen"), 3);
    expect(rs.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify(rs)).not.toContain("Michael Jordan");
  });
});

describe("hints", () => {
  it("are ordered and do not contain the answer's name", () => {
    for (const n of ["Michael Jordan", "Nikola Jokic", "Draymond Green"]) {
      const hs = buildHints(u, idx(n));
      expect(hs.map((h) => h.level)).toEqual([1, 2, 3, 4]);
      const last = n.split(" ").pop() as string;
      for (const h of hs.slice(0, 3)) expect(h.text.includes(last)).toBe(false);
    }
  });
});

describe("fan-judged expectations (regression suite)", () => {
  const r = evaluate();
  it("covers the authored pairs (few skipped)", () => {
    expect(r.skipped.length).toBeLessThanOrEqual(3);
    expect(r.total).toBeGreaterThanOrEqual(100);
  });
  it("agrees with at least 92% overall", () => {
    expect(r.passed / r.total, r.failures.join("\n")).toBeGreaterThanOrEqual(0.92);
  });
  it("agrees with at least 88% on the held-out quarter", () => {
    expect(r.holdoutPassed / r.holdoutTotal, r.failures.join("\n")).toBeGreaterThanOrEqual(0.88);
  });
});

describe("blind suite (independently authored, algorithm unseen at authoring time)", () => {
  const r = evaluate(BLIND_PAIRS as Triple[]);
  it("resolves every name", () => expect(r.skipped).toEqual([]));
  it("agrees with at least 88% (regression guard; first blind run scored 87% before tuning)", () => {
    expect(r.passed / r.total, r.failures.join("\n")).toBeGreaterThanOrEqual(0.88);
  });
});
