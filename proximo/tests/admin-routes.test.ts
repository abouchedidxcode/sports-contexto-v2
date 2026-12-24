import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as event } from "@/app/api/event/route";
import { POST as login } from "@/app/api/admin/login/route";
import { POST as logout } from "@/app/api/admin/logout/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { loadRoadmap } from "@/lib/server/roadmap";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const eventRequest = (body: unknown): Request => new Request("http://x/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const loginRequest = (token: string, ip = "203.0.113.7"): Request => {
  const form = new FormData();
  form.set("token", token);
  return new Request("http://x/api/admin/login", { method: "POST", body: form, headers: { "x-real-ip": ip } });
};

describe("/api/event with the store", () => {
  it("returns ok when the store is unconfigured and makes no network call", async () => {
    for (const key of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"]) vi.stubEnv(key, "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await event(eventRequest({ name: "gauntlet_start", mode: "daily", src: "newsletter-1" }));
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("returns ok when the store errors", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://up.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const res = await event(eventRequest({ name: "share_copied", mode: "daily" }));
    expect(await res.json()).toEqual({ ok: true });
  });
  it("still rejects a malformed source tag", async () => {
    const res = await event(eventRequest({ name: "gauntlet_start", mode: "daily", src: "Bad Tag!" }));
    expect(res.status).toBe(400);
  });
});

describe("admin routes", () => {
  it("answer 404 when ADMIN_TOKEN is unset", async () => {
    vi.stubEnv("ADMIN_TOKEN", "");
    expect((await login(loginRequest("anything"))).status).toBe(404);
    expect((await logout()).status).toBe(404);
  });
  it("rejects a wrong token without a cookie and accepts the right one with a scoped cookie", async () => {
    vi.stubEnv("ADMIN_TOKEN", "test-admin-token");
    const denied = await login(loginRequest("nope", "203.0.113.8"));
    expect(denied.status).toBe(303);
    expect(denied.headers.get("location")).toBe("/admin?login=denied");
    expect(denied.headers.get("set-cookie")).toBeNull();
    const ok = await login(loginRequest("test-admin-token", "203.0.113.9"));
    expect(ok.headers.get("location")).toBe("/admin");
    const cookie = ok.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^px_admin=\d+\./);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/admin");
    expect(cookie).not.toContain("test-admin-token");
  });
  it("rate limits repeated attempts", async () => {
    vi.stubEnv("ADMIN_TOKEN", "test-admin-token");
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await login(loginRequest("nope", "203.0.113.50"))).status);
    expect(statuses.slice(0, 10).every((status) => status === 303)).toBe(true);
    expect(statuses[11]).toBe(429);
  });
});

describe("admin exposure", () => {
  it("is disallowed in robots and absent from the sitemap", () => {
    expect(JSON.stringify(robots().rules)).toContain("/admin");
    expect(sitemap().some((entry) => entry.url.includes("/admin"))).toBe(false);
  });
  it("ships the roadmap with four columns", () => {
    expect(loadRoadmap().map((column) => column.name)).toEqual(["Now", "Next", "Later", "Parking lot"]);
  });
});
