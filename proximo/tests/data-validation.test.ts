import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import { FRANCHISE_NAMES } from "@/engine/franchises";
import type { Player } from "@/engine/types";

const u = loadUniverse();
const P = u.players;
const byName = (n: string): number => u.findByName(n);

describe("pack integrity", () => {
  it("has unique ids and non-empty names", () => {
    expect(new Set(P.map((p) => p.id)).size).toBe(P.length);
    expect(P.every((p) => p.name.trim().length > 1)).toBe(true);
  });
  it("has unique display names (duplicates are disambiguated)", () => {
    const names = P.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("has valid careers", () => {
    for (const p of P) {
      expect(p.debut, p.id).toBeLessThanOrEqual(p.last);
      expect(p.debut, p.id).toBeGreaterThanOrEqual(1946);
      expect(p.last, p.id).toBeLessThanOrEqual(u.pack.asOfSeason);
      expect(p.stints.length, p.id).toBeGreaterThan(0);
      for (const [s, f] of p.stints) {
        expect(s, p.id).toBeGreaterThanOrEqual(1946);
        expect(s, p.id).toBeLessThanOrEqual(u.pack.asOfSeason);
        expect(FRANCHISE_NAMES[f], `${p.id} franchise ${f}`).toBeDefined();
      }
    }
  });
  it("uses valid enums and ranges", () => {
    for (const p of P) {
      expect(["G", "F", "C"]).toContain(p.group);
      expect([0, 1, 2, 3]).toContain(p.tier);
      expect(p.stature).toBeGreaterThanOrEqual(0);
      expect(p.stature).toBeLessThanOrEqual(100);
      if (p.pop !== null) expect(p.pop).toBeLessThanOrEqual(100);
    }
  });
  it("has well-formed edges", () => {
    const seen = new Set<string>();
    const bad: string[] = [];
    for (const [a, b, seasons, games, last] of u.pack.teammates) {
      if (!(a < b && b < P.length && seasons > 0 && games >= -1 && last <= u.pack.asOfSeason)) bad.push(`${a}-${b}`);
      const k = `${a}|${b}`;
      if (seen.has(k)) bad.push(`dup ${k}`);
      seen.add(k);
    }
    expect(bad.slice(0, 5)).toEqual([]);
    for (const [a, b, rel] of u.pack.family) {
      expect(a).toBeLessThan(b);
      expect(["father_son", "brothers", "cousins", "other"]).toContain(rel);
    }
  });
  it("tiered players are guessable and carry editorial honors", () => {
    for (const p of P.filter((x) => x.tier > 0)) {
      expect(p.guessable, p.id).toBe(true);
      expect(p.honors.known, p.id).toBe(true);
    }
  });
  it("answer pools reference real, guessable players of the right tier", () => {
    const pools = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/answer-pools.json"), "utf8")) as { tiers: Record<string, string[]> };
    for (const [tier, ids] of Object.entries(pools.tiers)) {
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const p = P[u.idx(id)] as Player;
        expect(p.guessable).toBe(true);
        expect(p.tier).toBe(Number(tier));
      }
    }
    expect(pools.tiers["1"]?.length ?? 0).toBeGreaterThanOrEqual(60);
  });
  it("search index matches the guessable pool", () => {
    const idx = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/search-index.json"), "utf8")) as { v: string; items: { id: string }[] };
    expect(idx.v).toBe(u.pack.version);
    expect(idx.items.length).toBe(u.guessable.length);
  });
  it("search index shows each player's verified current team, not just the last ledger stint", () => {
    const idx = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/search-index.json"), "utf8")) as { items: { id: string; t: string }[] };
    const withCurrent = u.guessable.map((i) => u.players[i] as Player).filter((p) => p.ct);
    expect(withCurrent.length).toBeGreaterThan(0);
    for (const p of withCurrent) expect(idx.items.find((i) => i.id === p.id)?.t).toBe(p.ct);
  });
  it("folds accented names into search aliases", () => {
    const idx = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/data/search-index.json"), "utf8")) as { items: { n: string; q: string }[] };
    const luka = idx.items.find((i) => i.n === "Luka Dončić");
    expect(luka?.q).toContain("luka doncic");
  });
});

describe("teammate golden facts", () => {
  const must: [string, string, number][] = [
    ["Michael Jordan", "Scottie Pippen", 9], ["Stephen Curry", "Klay Thompson", 10], ["LeBron James", "Dwyane Wade", 4],
    ["Kobe Bryant", "Shaquille O'Neal", 7], ["Tim Duncan", "Tony Parker", 14], ["Tim Duncan", "Manu Ginobili", 14],
    ["John Stockton", "Karl Malone", 17], ["Larry Bird", "Kevin McHale", 12], ["Magic Johnson", "Kareem Abdul-Jabbar", 9],
    ["LeBron James", "Kyrie Irving", 3], ["Dirk Nowitzki", "Steve Nash", 5], ["Patrick Ewing", "Charles Oakley", 9],
  ];
  for (const [a, b, min] of must) {
    it(`${a} + ${b} were teammates for at least ${min} seasons`, () => {
      const e = u.teammates[byName(a)]?.get(byName(b));
      expect(e, "edge").toBeDefined();
      expect(e?.seasons ?? 0).toBeGreaterThanOrEqual(min);
    });
  }
  const never: [string, string][] = [
    ["LeBron James", "Kobe Bryant"], ["Stephen Curry", "Kobe Bryant"], ["Michael Jordan", "Magic Johnson"],
    ["Tim Duncan", "Kevin Garnett"], ["Kobe Bryant", "Kevin Durant"], ["Michael Jordan", "Larry Bird"],
  ];
  for (const [a, b] of never) {
    it(`${a} and ${b} were never teammates`, () => {
      expect(u.teammates[byName(a)]?.get(byName(b))).toBeUndefined();
    });
  }
});
