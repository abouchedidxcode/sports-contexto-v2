import { afterEach, describe, expect, it, vi } from "vitest";
import { command, pipeline, storeConfig, storeConfigured } from "@/lib/server/store";

const KEYS = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"];
const clear = (): void => KEYS.forEach((key) => vi.stubEnv(key, ""));
const reply = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status });

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("store config", () => {
  it("is off without env and prefers the Upstash names over the KV names", () => {
    expect(storeConfig({})).toBeNull();
    expect(storeConfig({ KV_REST_API_URL: "https://kv.example/", KV_REST_API_TOKEN: "kv" })).toEqual({ url: "https://kv.example", token: "kv" });
    expect(storeConfig({ UPSTASH_REDIS_REST_URL: "https://up.example", UPSTASH_REDIS_REST_TOKEN: "up", KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "kv" })?.url).toBe("https://up.example");
    expect(storeConfig({ UPSTASH_REDIS_REST_URL: "https://up.example" })).toBeNull();
  });
});

describe("store client", () => {
  it("does nothing and never calls fetch when unconfigured", async () => {
    clear();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(storeConfigured()).toBe(false);
    expect(await command(["PING"])).toBeNull();
    expect(await pipeline([["PING"]])).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts the command with a bearer token and unwraps the result", async () => {
    clear();
    vi.stubEnv("KV_REST_API_URL", "https://kv.example/");
    vi.stubEnv("KV_REST_API_TOKEN", "secret-token");
    const fetchMock = vi.fn().mockResolvedValue(reply({ result: "PONG" }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await command(["PING"])).toBe("PONG");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://kv.example");
    expect(init.body).toBe('["PING"]');
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer secret-token");
  });

  it("batches through /pipeline and nulls the entries that errored", async () => {
    clear();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://up.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    const fetchMock = vi.fn().mockResolvedValue(reply([{ result: 1 }, { error: "boom" }]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await pipeline([["INCR", "a"], ["BAD"]])).toEqual([1, null]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://up.example/pipeline");
  });

  it("returns null on http errors, rejections and timeouts instead of throwing", async () => {
    clear();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://up.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ error: "x" }, 500)));
    expect(await command(["PING"])).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect(await command(["PING"])).toBeNull();
    expect(await pipeline([["PING"]])).toBeNull();
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new Error("aborted"))))));
    const pending = command(["PING"]);
    await vi.advanceTimersByTimeAsync(900);
    expect(await pending).toBeNull();
    vi.useRealTimers();
  });
});
