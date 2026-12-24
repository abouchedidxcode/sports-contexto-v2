import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { guess, todayNumber } from "@/lib/server/gauntlet";

interface Check { name: string; status: "PASS" | "WARN" | "FAIL"; detail: string }
interface VerifyModule {
  easternDate(now?: Date): string;
  puzzleNumber(today: string, epoch: string): number;
  zoneForRank(rank: number): string;
  checkSecurityHeaders(headers: Headers, label?: string, local?: boolean): Check[];
  checkHome(status: number, contentType: string | null, body: string): Check[];
  checkInfoShape(info: unknown, opts?: Record<string, unknown>): Check[];
  checkGuessShape(result: unknown, guessId: string): Check[];
  checkRefusal(label: string, status: number, body: string): Check;
  checkRateLimitProbe(statuses: number[]): Check;
  checkRobots(status: number, contentType: string | null, body: string): Check;
  checkFailClosed(status: number, body: string): Check;
  checkTiming(timings: { label: string; ms: number }[], limit?: number): Check[];
  findNameLeaks(text: string, names: string[]): string[];
  exitCodeFor(results: Check[]): number;
  parseArgs(argv: string[]): { baseUrl: string | null; expectEpoch: string | null; json: boolean; expectFailClosed: boolean };
  isLocalUrl(url: string): boolean;
}

let v: VerifyModule;
beforeAll(async () => {
  const file = path.resolve(__dirname, "../scripts/verify-deploy.mjs");
  v = (await import(pathToFileURL(file).href)) as VerifyModule;
});

const goodHeaders = (): Headers => new Headers({
  "content-security-policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
});
const statuses = (checks: Check[]): string[] => checks.map((item) => item.status);
const TITLES = ["WARM-UP", "EASY", "MEDIUM", "TOUGH", "HARD", "EXPERT", "FINAL BOSS"];
const goodInfo = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  ref: { mode: "daily", n: 2 }, number: 2, date: "2026-10-20",
  rounds: TITLES.map((title, i) => ({ index: i + 1, title, band: "b", base: 100 })),
  hintCount: 8, shotClockSeconds: 24, nextResetIso: "2026-10-21T04:00:00.000Z", ...over,
});
const NOW = new Date("2026-10-20T15:00:00Z");
const infoOpts = { mode: "daily", expectEpoch: "2026-10-19", todayCandidates: ["2026-10-20"], now: NOW };

describe("epoch math", () => {
  it("is 0 before the epoch, 1 on it, and counts days after", () => {
    expect(v.puzzleNumber("2026-10-18", "2026-10-19")).toBe(0);
    expect(v.puzzleNumber("2026-10-01", "2026-10-19")).toBe(0);
    expect(v.puzzleNumber("2026-10-19", "2026-10-19")).toBe(1);
    expect(v.puzzleNumber("2026-10-20", "2026-10-19")).toBe(2);
    expect(v.puzzleNumber("2027-01-01", "2026-10-19")).toBe(75);
  });
  it("uses the Eastern calendar day", () => {
    expect(v.easternDate(new Date("2026-10-20T03:30:00Z"))).toBe("2026-10-19");
    expect(v.easternDate(new Date("2026-10-20T04:30:00Z"))).toBe("2026-10-20");
  });
  it("maps ranks to zones at the boundaries", () => {
    const pairs: [number, string][] = [[1, "target"], [2, "rim"], [5, "rim"], [6, "paint"], [15, "paint"], [16, "midrange"], [40, "midrange"], [41, "three"], [120, "three"], [121, "deep"], [400, "deep"], [401, "far"]];
    for (const [rank, zone] of pairs) expect(v.zoneForRank(rank)).toBe(zone);
  });
});

describe("security headers", () => {
  it("passes the configured set", () => expect(statuses(v.checkSecurityHeaders(goodHeaders()))).not.toContain("FAIL"));
  it("fails on a missing CSP, a wrong frame option and X-Powered-By", () => {
    const headers = goodHeaders();
    headers.delete("content-security-policy");
    headers.set("x-frame-options", "SAMEORIGIN");
    headers.set("x-powered-by", "Next.js");
    const failed = v.checkSecurityHeaders(headers).filter((item) => item.status === "FAIL").map((item) => item.name);
    expect(failed).toEqual(expect.arrayContaining(["headers: Content-Security-Policy", "headers: x-frame-options", "headers: x-powered-by"]));
  });
  it("flags unsafe-eval as FAIL remotely and WARN locally", () => {
    const headers = goodHeaders();
    headers.set("content-security-policy", `${headers.get("content-security-policy")}; script-src 'unsafe-eval'`);
    expect(statuses(v.checkSecurityHeaders(headers, "h", false))).toContain("FAIL");
    expect(statuses(v.checkSecurityHeaders(headers, "h", true))).not.toContain("FAIL");
  });
});

describe("home page", () => {
  it("requires 200 HTML with the title text", () => {
    expect(v.checkHome(200, "text/html; charset=utf-8", "<h1>Proximo Hoops</h1>")[0]?.status).toBe("PASS");
    expect(v.checkHome(200, "text/html", "<h1>Other</h1>")[0]?.status).toBe("FAIL");
    expect(v.checkHome(500, "text/html", "Proximo Hoops")[0]?.status).toBe("FAIL");
    expect(v.checkHome(200, "application/json", "Proximo Hoops")[0]?.status).toBe("FAIL");
  });
});

describe("daily info shape", () => {
  it("passes a correct response for the right epoch", () => expect(statuses(v.checkInfoShape(goodInfo(), infoOpts))).not.toContain("FAIL"));
  it("accepts the pre-launch preview (number 0) before the epoch", () => {
    const info = goodInfo({ ref: { mode: "daily", n: 0 }, number: 0, date: "2026-10-18", nextResetIso: "2026-10-19T04:00:00.000Z" });
    const out = v.checkInfoShape(info, { ...infoOpts, now: new Date("2026-10-18T15:00:00Z"), todayCandidates: ["2026-10-18"] });
    expect(statuses(out)).not.toContain("FAIL");
  });
  it("fails when the puzzle number disagrees with the epoch", () => {
    const out = v.checkInfoShape(goodInfo({ ref: { mode: "daily", n: 5 }, number: 5 }), infoOpts);
    expect(out.find((item) => item.name === "daily info: puzzle number")?.status).toBe("FAIL");
  });
  it("warns, not fails, when no epoch is supplied", () => {
    const out = v.checkInfoShape(goodInfo(), { ...infoOpts, expectEpoch: null });
    expect(out.find((item) => item.name === "daily info: puzzle number")?.status).toBe("WARN");
  });
  it("fails on wrong round count or order", () => {
    const rounds = goodInfo().rounds as { title: string }[];
    expect(statuses(v.checkInfoShape(goodInfo({ rounds: rounds.slice(0, 6) }), infoOpts))).toContain("FAIL");
    expect(statuses(v.checkInfoShape(goodInfo({ rounds: [...rounds].reverse() }), infoOpts))).toContain("FAIL");
  });
  it("fails on answer-like fields and on leaked player names", () => {
    expect(statuses(v.checkInfoShape(goodInfo({ answer: "x" }), infoOpts))).toContain("FAIL");
    const rounds = (goodInfo().rounds as Record<string, unknown>[]).map((round, i) => (i === 0 ? { ...round, ids: ["a"] } : round));
    expect(statuses(v.checkInfoShape(goodInfo({ rounds }), infoOpts))).toContain("FAIL");
    const named = v.checkInfoShape(goodInfo({ date: "2026-10-20" }), { ...infoOpts, names: ["FINAL BOSS"] });
    expect(named.find((item) => item.name === "daily info: no player names")?.status).toBe("FAIL");
  });
  it("fails when the date is not today in Eastern time", () => {
    expect(statuses(v.checkInfoShape(goodInfo({ date: "2026-10-19" }), infoOpts))).toContain("FAIL");
  });
  it("fails when the next reset is in the past or too far away", () => {
    expect(statuses(v.checkInfoShape(goodInfo({ nextResetIso: "2026-10-20T04:00:00.000Z" }), infoOpts))).toContain("FAIL");
    expect(statuses(v.checkInfoShape(goodInfo({ nextResetIso: "2026-10-25T04:00:00.000Z" }), infoOpts))).toContain("FAIL");
  });
  it("checks a practice response has a token and no number", () => {
    const info = goodInfo({ ref: { mode: "practice", token: "abc.def" }, number: null, date: null, nextResetIso: null });
    expect(statuses(v.checkInfoShape(info, { mode: "practice" }))).not.toContain("FAIL");
  });
});

describe("guess shape", () => {
  const ok = { guessId: "x", guessName: "X Y", rank: 50, zone: "three", reasons: [{ kind: "team", text: "t" }], solved: false };
  it("passes rank and zone without an answer", () => expect(v.checkGuessShape(ok, "x")[0]?.status).toBe("PASS"));
  it("fails if an answer card is present", () => expect(v.checkGuessShape({ ...ok, answer: { name: "N" } }, "x")[0]?.status).toBe("FAIL"));
  it("fails on a zone that disagrees with the rank", () => expect(v.checkGuessShape({ ...ok, zone: "rim" }, "x")[0]?.status).toBe("FAIL"));
  it("warns when the guess happens to solve", () => expect(v.checkGuessShape({ ...ok, solved: true, rank: 1, zone: "target" }, "x")[0]?.status).toBe("WARN"));
  it("accepts a sealed Foresight ledger", () => expect(v.checkGuessShape({ ...ok, ledger: "aB3_-".repeat(22) }, "x")[0]?.status).toBe("PASS"));
  it("fails on a ledger that is readable, empty or not text", () => {
    for (const ledger of ['{"t":"f","k":"d:65","m":"0010000","exp":1797978943620}', "0010000", "", null]) {
      expect(v.checkGuessShape({ ...ok, ledger }, "x")[0]?.detail).toBe("ledger is not a sealed token");
    }
  });
  it("still fails when a non-solving guess hints at later answers", () => {
    for (const hint of [{ foresight: 2 }, { early: 1 }, { proof: "p" }]) expect(v.checkGuessShape({ ...ok, ...hint }, "x")[0]?.status).toBe("FAIL");
  });
  it("accepts what the game server really returns, so new fields are caught before a deploy", () => {
    const ref = { mode: "daily", n: todayNumber() } as const;
    const results = ["lebron-james", "stephen-curry"].map((id) => ({ id, result: guess(ref, 1, id) }));
    const miss = results.find(({ result }) => "solved" in result && !result.solved);
    expect(v.checkGuessShape(miss?.result, miss?.id ?? "")[0]).toMatchObject({ status: "PASS" });
  });
  it("fails on unknown fields", () => expect(v.checkGuessShape({ ...ok, secret: 1 }, "x")[0]?.status).toBe("FAIL"));
});

describe("refusals, rate limit, robots, fail-closed, timing", () => {
  it("accepts a 4xx and rejects 5xx, 200 and answer-bearing bodies", () => {
    expect(v.checkRefusal("r", 400, '{"error":"bad-token"}').status).toBe("PASS");
    expect(v.checkRefusal("r", 500, "{}").status).toBe("FAIL");
    expect(v.checkRefusal("r", 200, "{}").status).toBe("FAIL");
    expect(v.checkRefusal("r", 400, '{"answer":{}}').status).toBe("FAIL");
  });
  it("classifies rate-limit probes", () => {
    expect(v.checkRateLimitProbe([200, 200, 200, 200, 200]).status).toBe("PASS");
    expect(v.checkRateLimitProbe([200, 429, 429, 429, 429]).status).toBe("WARN");
    expect(v.checkRateLimitProbe([200, 500, 200, 200, 200]).status).toBe("FAIL");
  });
  it("treats a missing robots.txt as a warning and an HTML body as a failure", () => {
    expect(v.checkRobots(404, "text/html", "").status).toBe("WARN");
    expect(v.checkRobots(200, "text/plain", "User-agent: *\nAllow: /").status).toBe("PASS");
    expect(v.checkRobots(200, "text/html", "<html></html>").status).toBe("FAIL");
  });
  it("recognises a clean fail-closed 500", () => {
    expect(v.checkFailClosed(500, '{"error":"server-error"}').status).toBe("PASS");
    expect(v.checkFailClosed(200, "{}").status).toBe("FAIL");
    expect(v.checkFailClosed(500, "PROXIMO_SECRET is not set").status).toBe("FAIL");
  });
  it("warns about calls slower than the limit", () => {
    const out = v.checkTiming([{ label: "a", ms: 100 }, { label: "b", ms: 2500 }]);
    expect(out).toHaveLength(1);
    expect(out[0]?.status).toBe("WARN");
    expect(v.checkTiming([{ label: "a", ms: 5 }])[0]?.status).toBe("PASS");
  });
});

describe("helpers", () => {
  it("exits 1 only when something FAILs", () => {
    expect(v.exitCodeFor([{ name: "a", status: "WARN", detail: "" }])).toBe(0);
    expect(v.exitCodeFor([{ name: "a", status: "FAIL", detail: "" }])).toBe(1);
  });
  it("parses arguments and trims a trailing slash", () => {
    expect(v.parseArgs(["https://x.vercel.app/", "--expect-epoch=2026-10-19", "--json", "--expect-fail-closed"])).toEqual({ baseUrl: "https://x.vercel.app", expectEpoch: "2026-10-19", json: true, expectFailClosed: true });
  });
  it("detects local URLs and name leaks", () => {
    expect(v.isLocalUrl("http://localhost:3000")).toBe(true);
    expect(v.isLocalUrl("https://localhost.evil.com")).toBe(false);
    expect(v.findNameLeaks("hello Michael Jordan", ["Michael Jordan", "Magic Johnson"])).toEqual(["Michael Jordan"]);
  });
});
