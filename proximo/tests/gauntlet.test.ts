import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { dailyGauntlet, diversityOk, metaOf, practiceGauntlet, ROUND_COUNT, assignBands, easiness, type BandFile, type Meta } from "@/engine/gauntlet";
import { buildHints } from "@/engine/hints";
import { BANDS, BENCHMARK, bandFor, MAX_TOTAL, roundPoints, shareBucket } from "@/engine/scoring";
import type { Player } from "@/engine/types";

const u = loadUniverse();
const bandFile = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
const meta = new Map<string, Meta>(u.players.map((p) => [p.id, metaOf(p)] as [string, Meta]));
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const P = (id: string): Player => u.players[u.idx(id)] as Player;

describe("bands", () => {
  it("has seven non-trivial bands of distinct players", () => {
    expect(bandFile.bands).toHaveLength(ROUND_COUNT);
    const all = bandFile.bands.flat();
    expect(new Set(all).size).toBe(all.length);
    for (const b of bandFile.bands) expect(b.length).toBeGreaterThanOrEqual(30);
  });
  it("gets harder: mean easiness falls from round 1 to round 7", () => {
    const mean = (ids: string[]): number => ids.reduce((s, id) => s + easiness({ id, tier: P(id).tier as 1 | 2 | 3, stature: P(id).stature, pop: P(id).pop }), 0) / ids.length;
    const means = bandFile.bands.map(mean);
    for (let i = 1; i < 7; i++) expect(means[i] as number, `band ${i + 1}`).toBeLessThanOrEqual((means[i - 1] as number) + 0.01);
    expect(means[0] as number).toBeGreaterThan((means[6] as number) + 30);
  });
  it("only admits players that pass the fairness gates (four hints, strong signature)", () => {
    for (const id of bandFile.bands.flat()) {
      const hs = buildHints(u, u.idx(id));
      expect(hs).toHaveLength(4);
      expect(hs[2]?.strong, id).toBe(true);
    }
  });
  it("assignBands is deterministic and respects tiers", () => {
    const cands = bandFile.bands.flat().map((id) => ({ id, tier: P(id).tier as 1 | 2 | 3, stature: P(id).stature, pop: P(id).pop }));
    expect(assignBands(cands)).toEqual(assignBands([...cands].reverse()));
    const bands = assignBands(cands);
    const tierMean = (ids: string[]): number => ids.reduce((s, id) => s + P(id).tier, 0) / ids.length;
    expect(tierMean(bands[0] ?? [])).toBeLessThan(1.3);
    expect(tierMean(bands[6] ?? [])).toBeGreaterThan(2.7);
  });
});

describe("daily generator", () => {
  const seed = "gauntlet-test-secret-0123456789";
  const days = Array.from({ length: 365 }, (_, i) => dailyGauntlet(i + 1, bandFile.bands, meta, seed, fnv));
  it("is deterministic and puts one player from each band in each round", () => {
    expect(dailyGauntlet(10, bandFile.bands, meta, seed, fnv)).toEqual(days[9]);
    days.forEach((ids) => ids.forEach((id, r) => expect(bandFile.bands[r]).toContain(id)));
  });
  it("is varied: nearly every day passes the diversity rules", () => {
    const ok = days.filter((ids) => diversityOk(ids, meta)).length;
    expect(ok / days.length).toBeGreaterThanOrEqual(0.9);
  });
  it("does not repeat a player too soon within a band", () => {
    for (let r = 0; r < ROUND_COUNT; r++) {
      const last = new Map<string, number>();
      let minGap = Infinity;
      days.forEach((ids, d) => { const id = ids[r] as string; const p = last.get(id); if (p !== undefined) minGap = Math.min(minGap, d - p); last.set(id, d); });
      expect(minGap, `round ${r + 1}`).toBeGreaterThanOrEqual(Math.floor((bandFile.bands[r] as string[]).length * 0.4));
    }
  });
  it("uses most of every band over a year", () => {
    for (let r = 0; r < ROUND_COUNT; r++) {
      const used = new Set(days.map((ids) => ids[r]));
      expect(used.size / (bandFile.bands[r] as string[]).length).toBeGreaterThanOrEqual(0.8);
    }
  });
  it("spreads across franchises and eras", () => {
    const franchises = new Set(days.flat().map((id) => meta.get(id)?.franchise));
    const decades = new Set(days.flat().map((id) => meta.get(id)?.decade));
    expect(franchises.size).toBeGreaterThanOrEqual(25);
    expect(decades.size).toBeGreaterThanOrEqual(6);
  });
  it("practice gauntlets are seeded, banded and diverse", () => {
    const a = practiceGauntlet("seed-a", bandFile.bands, meta, fnv);
    expect(practiceGauntlet("seed-a", bandFile.bands, meta, fnv)).toEqual(a);
    expect(a).not.toEqual(practiceGauntlet("seed-b", bandFile.bands, meta, fnv));
    let ok = 0;
    for (let i = 0; i < 100; i++) if (diversityOk(practiceGauntlet(`s${i}`, bandFile.bands, meta, fnv), meta)) ok++;
    expect(ok).toBeGreaterThanOrEqual(90);
  });
});

describe("scoring (shot-clock menu, D45)", () => {
  it("pays from a fixed menu by clock hints showing, and nothing for a pass", () => {
    expect([0, 1, 2, 3, 4].map((h) => roundPoints("solved", h))).toEqual([220, 130, 80, 40, 40]);
    expect(roundPoints("solved", 9)).toBe(40);
    expect(roundPoints("passed", 0)).toBe(0);
  });
  it("seven swishes is the maximum, and 1,000 is a feat, not a cap", () => {
    expect(Array.from({ length: 7 }, () => roundPoints("solved", 0)).reduce((a, b) => a + b, 0)).toBe(MAX_TOTAL);
    expect(MAX_TOTAL).toBeGreaterThan(BENCHMARK);
    expect(Array.from({ length: 7 }, () => roundPoints("solved", 2)).reduce((a, b) => a + b, 0)).toBeLessThan(BENCHMARK);
  });
  it("bands map totals to names, with two bands above 1,000", () => {
    expect(bandFor(0)).toBe("BENCH");
    expect(bandFor(599)).toBe("ROTATION");
    expect(bandFor(770)).toBe("STARTER");
    expect(bandFor(999)).toBe("ALL-STAR");
    expect(bandFor(1000)).toBe("THOUSAND CLUB");
    expect(bandFor(MAX_TOTAL)).toBe("MVP");
    expect(BANDS.filter((b) => b.min >= BENCHMARK)).toHaveLength(2);
  });
  it("share buckets follow the clock tiers", () => {
    expect([0, 1, 2, 3, 4].map((h) => shareBucket("solved", h))).toEqual(["swish", "bucket", "worked", "late", "late"]);
    expect(shareBucket("passed", 0)).toBe("passed");
  });
});
