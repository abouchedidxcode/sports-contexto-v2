import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { loadUniverse } from "@/engine/load";
import * as chainModule from "@/engine/chain";
import { ROUND_COUNT, type BandFile } from "@/engine/gauntlet";
import { resolveGauntlet, todayInfo } from "@/lib/server/gauntlet";

process.env["PROXIMO_EPOCH"] = "2026-11-02";
const LAUNCHED = new Date("2026-11-20T15:00:00Z"); // puzzle #19
const PREVIEW = new Date("2026-10-20T15:00:00Z"); // before the epoch

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("title screen info", () => {
  it("matches the info of the fully resolved puzzle, before and after launch", () => {
    for (const [now, number] of [[LAUNCHED, 19], [PREVIEW, 0]] as const) {
      const resolved = resolveGauntlet({ mode: "daily", n: number }, now);
      if ("error" in resolved) throw new Error(resolved.error);
      expect(todayInfo(now)).toEqual(resolved.info);
    }
  });
  it("never builds a chain, so it stays fast on a cold server", () => {
    const daily = vi.spyOn(chainModule, "dailyChain");
    const practice = vi.spyOn(chainModule, "practiceChain");
    todayInfo(new Date("2027-11-20T15:00:00Z"));
    todayInfo(new Date("2026-10-21T15:00:00Z"));
    expect(daily).not.toHaveBeenCalled();
    expect(practice).not.toHaveBeenCalled();
  });
  it("still refuses to serve in production without a secret", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PROXIMO_SECRET", "");
    expect(() => todayInfo(LAUNCHED)).toThrow(/PROXIMO_SECRET/);
  });
});

describe("schedule cost", () => {
  it("hashes each candidate at most once per round and attempt", () => {
    const { bands } = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
    const calls = new Map<string, number>();
    const hash = (input: string): number => {
      calls.set(input, (calls.get(input) ?? 0) + 1);
      let value = 2166136261;
      for (let i = 0; i < input.length; i++) value = Math.imul(value ^ input.charCodeAt(i), 16777619);
      return value >>> 0;
    };
    expect(chainModule.dailyChain(loadUniverse(), bands, 30, "cost-test", hash)).toHaveLength(ROUND_COUNT);
    // Two attempts at most: resting recent players first, then least recently used.
    expect(Math.max(...calls.values())).toBeLessThanOrEqual(2);
  });
});
