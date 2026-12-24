import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { loadUniverse } from "@/engine/load";
import { dailyChain, practiceChain, RECENT_DAYS, validateChain } from "@/engine/chain";
import { DAILY_POOL } from "@/engine/daily-pool";
import { buildHints, signatureFacts } from "@/engine/hints";
import { ROUND_COUNT, type BandFile } from "@/engine/gauntlet";
import { eraNames, POOL_SIZE, recognizableBands } from "@/pipeline/daily-pool";

const u = loadUniverse();
const original = JSON.parse(fs.readFileSync("data/pack/gauntlet-bands.json", "utf8")) as BandFile;
const { views } = JSON.parse(fs.readFileSync("data/raw/recognition.json", "utf8")) as { views: Record<string, number> };
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const DAYS = 180;
const run = (withPool: boolean): string[][] => Array.from({ length: DAYS }, (_, i) => dailyChain(u, original.bands, i + 1, "pool-test", fnv, withPool ? DAILY_POOL : undefined));
const before = run(false);
const after = run(true);
const pool = new Set(DAILY_POOL.bands.flat());

describe("recognizable-player pool", () => {
  it("matches what the pipeline builds from the committed page views", () => {
    expect(recognizableBands(u, views, eraNames(process.cwd()))).toEqual(DAILY_POOL.bands);
    expect(pool.size).toBe(POOL_SIZE);
    expect(DAILY_POOL.bands).toHaveLength(ROUND_COUNT);
  }, 60_000);
  it("includes the Kobe and LeBron era names the old clue rule shut out", () => {
    for (const name of ["Jamal Crawford", "Monta Ellis", "Nate Robinson", "Josh Smith", "Jermaine O'Neal", "Lou Williams", "Greg Oden", "Danny Granger", "Michael Redd", "Michael Finley", "Victor Wembanyama", "Zion Williamson"]) {
      const player = u.players.find((p) => p.name === name);
      expect(player && pool.has(player.id), name).toBe(true);
    }
  });
  it("gives every player four distinctive clues", () => {
    for (const id of pool) expect(buildHints(u, u.idx(id)).every((hint) => hint.strong), id).toBe(true);
  });
  it("leaves every puzzle before the switch untouched", () => {
    expect(after.slice(0, DAILY_POOL.fromDay - 1)).toEqual(before.slice(0, DAILY_POOL.fromDay - 1));
  });
  it("uses only recognizable players from the switch on, in valid chains that open with an icon", () => {
    for (const ids of after.slice(DAILY_POOL.fromDay - 1)) {
      expect(validateChain(u, ids)).toEqual([]);
      expect(ids.every((id) => pool.has(id))).toBe(true);
      expect(DAILY_POOL.bands[0]).toContain(ids[0]);
    }
  });
  it("keeps the sit-out across the switch", () => {
    const last = new Map<string, number>();
    after.forEach((ids, day) => ids.forEach((id) => { const prev = last.get(id); if (prev !== undefined) expect(day - prev).toBeGreaterThan(RECENT_DAYS); last.set(id, day); }));
  });
  it("leaves out the players that made puzzle 66 too hard", () => {
    for (const id of ["larry-nance", "terrell-brandon", "rasho-nesterovic", "jose-calderon"]) expect(pool.has(id), id).toBe(false);
  });
  it("supports random chains", () => {
    for (const seed of ["a", "b", "c", "d", "e", "f"]) expect(validateChain(u, practiceChain(u, DAILY_POOL.bands, seed, fnv))).toEqual([]);
  });
});

describe("vague relative clue", () => {
  it("only takes a clue slot when there is no better fact to use", () => {
    for (const id of original.bands.flat()) {
      if (!buildHints(u, u.idx(id)).some((hint) => hint.text.includes("another NBA player"))) continue;
      expect(new Set(signatureFacts(u, u.idx(id)).map((fact) => fact.kind)).size, id).toBeLessThanOrEqual(2);
    }
  });
});
