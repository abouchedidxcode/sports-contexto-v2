import { afterEach, describe, expect, it, vi } from "vitest";
import { eventCommands, normalizeTerm, recordEvent, type ProductEvent } from "@/lib/server/analytics";

const DAY = "2026-11-20";
const KEY = `px:d:${DAY}`;
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("eventCommands", () => {
  it("counts starts per mode and an optional source tag", () => {
    expect(eventCommands({ name: "gauntlet_start", mode: "daily" }, DAY)).toEqual([["HINCRBY", KEY, "start:daily", 1], ["EXPIRE", KEY, 400 * 86_400]]);
    const tagged = eventCommands({ name: "gauntlet_start", mode: "practice", src: "reddit-1" }, DAY);
    expect(tagged).toContainEqual(["HINCRBY", KEY, "src:reddit-1", 1]);
    expect(tagged).toContainEqual(["HINCRBY", KEY, "start:practice", 1]);
  });
  it("records cleared rounds with guess sums for averages", () => {
    const commands = eventCommands({ name: "round_cleared", mode: "daily", round: 3, guesses: 5, hints: 2 }, DAY);
    expect(commands).toContainEqual(["HINCRBY", KEY, "cleared:daily:3", 1]);
    expect(commands).toContainEqual(["HINCRBY", KEY, "guesses_sum:daily:3", 5]);
    expect(commands).toContainEqual(["HINCRBY", KEY, "guesses_n:daily:3", 1]);
    expect(commands).toContainEqual(["HINCRBY", KEY, "hints_sum:daily:3", 2]);
  });
  it("keeps passed rounds out of the guess averages", () => {
    const commands = eventCommands({ name: "round_passed", mode: "daily", round: 2, guesses: 9 }, DAY);
    expect(commands).toContainEqual(["HINCRBY", KEY, "passed:daily:2", 1]);
    expect(JSON.stringify(commands)).not.toContain("guesses_sum");
  });
  it("buckets shot-clock scores by 100 and counts hints and shares", () => {
    expect(eventCommands({ name: "gauntlet_complete", mode: "daily", score: 1040 }, DAY)).toContainEqual(["HINCRBY", KEY, "k:daily:10", 1]);
    expect(eventCommands({ name: "hint_used", mode: "daily", round: 4 }, DAY)).toContainEqual(["HINCRBY", KEY, "hint:daily:4", 1]);
    expect(eventCommands({ name: "share_copied", mode: "practice" }, DAY)).toContainEqual(["HINCRBY", KEY, "share:practice", 1]);
  });
  it("keeps search misses in a capped, expiring monthly sorted set", () => {
    expect(eventCommands({ name: "search_miss", mode: "daily", term: "  Giannis  " }, DAY)).toEqual([
      ["ZINCRBY", "px:miss:2026-11", 1, "giannis"],
      ["ZREMRANGEBYRANK", "px:miss:2026-11", 0, -501],
      ["EXPIRE", "px:miss:2026-11", 90 * 86_400],
    ]);
    expect(eventCommands({ name: "search_miss", mode: "daily", term: "   " }, DAY)).toEqual([]);
    expect(normalizeTerm("De  Andre")).toBe("de andre");
  });
});

describe("recordEvent", () => {
  const evt: ProductEvent = { name: "gauntlet_start", mode: "daily" };
  it("makes no network call when the store is unconfigured", () => {
    for (const key of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"]) vi.stubEnv(key, "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    recordEvent(evt);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("sends one pipeline request when configured, even outside a request scope", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://up.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    const fetchMock = vi.fn().mockResolvedValue(new Response("[]"));
    vi.stubGlobal("fetch", fetchMock);
    recordEvent(evt, new Date("2026-11-20T15:00:00Z"));
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://up.example/pipeline");
    expect(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body)).toContain("px:d:2026-11-20");
  });
});
