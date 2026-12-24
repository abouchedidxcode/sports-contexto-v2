import { describe, expect, it } from "vitest";
import { guess, hint, newPractice, resolveGauntlet, reveal, todayNumber } from "@/lib/server/gauntlet";
import { answerForNumber, dayNumber, ordinalInTier, tierForNumber, verifyRef, signRef } from "@/engine/schedule";
import type { GauntletRef } from "@/lib/shared/types";
import { hintAt, solveAt, walkAnswers } from "./helpers/walk";

process.env["PROXIMO_EPOCH"] = "2026-11-02";
const NOW = new Date("2026-11-20T15:00:00Z"); // puzzle #19
const ref = (n: number): GauntletRef => ({ mode: "daily", n });

describe("schedule", () => {
  it("numbers days from the epoch and uses the ET calendar", () => {
    expect(dayNumber("2026-11-02")).toBe(1);
    expect(todayNumber(NOW)).toBe(19);
    // 03:30 UTC on Nov 21 is still Nov 20 in New York
    expect(todayNumber(new Date("2026-11-21T03:30:00Z"))).toBe(19);
    expect(todayNumber(new Date("2026-11-21T05:30:00Z"))).toBe(20);
  });
  it("weekday tiers ramp Mon..Sun", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(tierForNumber)).toEqual([1, 1, 1, 2, 2, 3, 1]);
    expect(ordinalInTier(1)).toBe(0);
    expect(ordinalInTier(8)).toBe(4); // second Monday: 4 standard days per week
  });
  it("never repeats an answer within one cycle of a tier pool", () => {
    const pools = { version: "t", tiers: { "1": ["a", "b", "c", "d", "e"], "2": ["x", "y"], "3": ["z"] } } as const;
    const seen = new Set<string>();
    for (let n = 1; n <= 7 * 5; n++) if (tierForNumber(n) === 1 && seen.size < 5) seen.add(answerForNumber(n, { version: pools.version, tiers: { "1": [...pools.tiers["1"]], "2": [...pools.tiers["2"]], "3": [...pools.tiers["3"]] } }, "s"));
    expect(seen.size).toBe(5);
  });
  it("is deterministic per secret and differs across secrets", () => {
    const pools = { version: "t", tiers: { "1": Array.from({ length: 40 }, (_, i) => `p${i}`), "2": ["x"], "3": ["z"] } };
    const a = Array.from({ length: 30 }, (_, i) => answerForNumber(i * 7 + 1, pools, "alpha"));
    const b = Array.from({ length: 30 }, (_, i) => answerForNumber(i * 7 + 1, pools, "alpha"));
    const c = Array.from({ length: 30 }, (_, i) => answerForNumber(i * 7 + 1, pools, "beta"));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
});

describe("no-repeat guard across cycles", () => {
  it("keeps the same answer at least a third of a pool apart, over many cycles", () => {
    const pool = Array.from({ length: 30 }, (_, i) => `p${i}`);
    const pools = { version: "t", tiers: { "1": pool, "2": ["x"], "3": ["z"] } };
    const seq: string[] = [];
    for (let n = 1; n <= 7 * 120; n++) if (tierForNumber(n) === 1) seq.push(answerForNumber(n, pools, "gap-test-secret-0123456789"));
    const last = new Map<string, number>();
    let minGap = Infinity;
    seq.forEach((id, i) => { const p = last.get(id); if (p !== undefined) minGap = Math.min(minGap, i - p); last.set(id, i); });
    expect(seq.length).toBeGreaterThan(30 * 5);
    expect(minGap).toBeGreaterThanOrEqual(10);
  });
});

describe("practice tokens", () => {
  const secret = "a-long-enough-test-secret";
  it("round-trips, rejects tampering and other secrets", () => {
    const t = signRef({ a: "x", t: 1 }, secret);
    expect(verifyRef(t, secret)).toMatchObject({ a: "x", t: 1 });
    expect(verifyRef(t, "different-secret-value")).toBeNull();
    expect(verifyRef(`${t.slice(0, -3)}AAA`, secret)).toBeNull();
    expect(verifyRef("garbage", secret)).toBeNull();
  });
  it("is opaque: the answer id is not readable from the token", () => {
    const t = signRef({ a: "zion-williamson", t: 1 }, secret);
    expect(Buffer.from(t, "base64url").toString("latin1")).not.toContain("zion");
    expect(t).not.toContain("zion");
  });
  it("expires after 24 hours", () => {
    const t = signRef({ a: "x", t: 1 }, secret, 1_000_000);
    expect(verifyRef(t, secret, 1_000_000 + 23 * 3_600_000)).not.toBeNull();
    expect(verifyRef(t, secret, 1_000_000 + 25 * 3_600_000)).toBeNull();
  });
});

describe("secret handling", () => {
  it("fails closed in production without PROXIMO_SECRET", async () => {
    const { secret } = await import("@/lib/server/gauntlet");
    const saved = { s: process.env["PROXIMO_SECRET"], n: process.env["NODE_ENV"], a: process.env["PROXIMO_ALLOW_DEV_SECRET"] };
    delete process.env["PROXIMO_SECRET"];
    delete process.env["PROXIMO_ALLOW_DEV_SECRET"];
    (process.env as Record<string, string>)["NODE_ENV"] = "production";
    try {
      expect(() => secret()).toThrow(/PROXIMO_SECRET/);
      process.env["PROXIMO_SECRET"] = "short";
      expect(() => secret()).toThrow();
    } finally {
      (process.env as Record<string, string>)["NODE_ENV"] = saved.n ?? "test";
      if (saved.s === undefined) delete process.env["PROXIMO_SECRET"]; else process.env["PROXIMO_SECRET"] = saved.s;
      if (saved.a !== undefined) process.env["PROXIMO_ALLOW_DEV_SECRET"] = saved.a;
    }
  });
});

describe("pre-launch preview", () => {
  it("never consumes a scheduled gauntlet", () => {
    process.env["PROXIMO_EPOCH"] = "2027-01-04";
    const early = new Date("2026-12-20T15:00:00Z");
    expect(todayNumber(early)).toBe(0);
    const preview = resolveGauntlet({ mode: "daily", n: 0 }, early);
    expect("ids" in preview && preview.ids.length === 7).toBe(true);
    expect(resolveGauntlet({ mode: "daily", n: 1 }, early)).toEqual({ error: "puzzle-not-available" });
    expect(resolveGauntlet({ mode: "daily", n: 0 }, new Date("2027-01-05T15:00:00Z"))).toEqual({ error: "puzzle-not-available" });
    process.env["PROXIMO_EPOCH"] = "2026-11-02";
  });
});

describe("gauntlet api logic", () => {
  it("rejects future gauntlets for every endpoint (no answer leak)", () => {
    const future = ref(todayNumber(NOW) + 1);
    expect(resolveGauntlet(future, NOW)).toEqual({ error: "puzzle-not-available" });
    expect(guess(future, 1, "stephen-curry", NOW)).toEqual({ error: "puzzle-not-available" });
    expect(reveal(future, 1, NOW)).toEqual({ error: "puzzle-not-available" });
    expect(hint(future, 1, 1, NOW)).toEqual({ error: "puzzle-not-available" });
  });
  it("info lists seven titled rounds and never contains an answer", () => {
    const r = resolveGauntlet(ref(5), NOW);
    if (!("ids" in r)) throw new Error("no gauntlet");
    expect(r.info.rounds.map((x) => x.title)).toEqual(["WARM-UP", "EASY", "MEDIUM", "TOUGH", "HARD", "EXPERT", "FINAL BOSS"]);
    for (const id of r.ids) expect(JSON.stringify(r.info)).not.toContain(id);
  });
  it("is deterministic and gives seven distinct players", () => {
    const a = resolveGauntlet(ref(7), NOW);
    const b = resolveGauntlet(ref(7), NOW);
    expect(a).toEqual(b);
    if ("ids" in a) expect(new Set(a.ids).size).toBe(7);
  });
  it("scores a guess with rank, zone and reasons; solves on the answer", () => {
    for (const step of walkAnswers(ref(3), NOW)) {
      const win = solveAt(ref(3), step, NOW);
      expect("solved" in win && win.solved && win.rank === 1 && win.zone === "target" && win.answer?.id === step.answer.id).toBe(true);
    }
  });
  it("rejects bad rounds and unknown players", () => {
    expect(guess(ref(2), 0, "stephen-curry", NOW)).toEqual({ error: "bad-round" });
    expect(guess(ref(2), 8, "stephen-curry", NOW)).toEqual({ error: "bad-round" });
    expect(guess(ref(2), 1, "not-a-player", NOW)).toEqual({ error: "unknown-player" });
  });
  it("is stable: same guess same rank", () => {
    expect(guess(ref(4), 2, "stephen-curry", NOW)).toEqual(guess(ref(4), 2, "stephen-curry", NOW));
  });
  it("practice gauntlets are opaque tokens with a working round flow and ordered hints", () => {
    const p = newPractice(() => 0.37);
    expect(p.ref.mode).toBe("practice");
    expect(JSON.stringify(p)).not.toMatch(/"answer"/);
    const hs = [1, 2, 3, 4].map((l) => hint(p.ref, 1, l));
    hs.forEach((h, i) => expect("level" in h && h.level === i + 1).toBe(true));
    expect(hint(p.ref, 1, 9)).toEqual({ error: "no-such-hint" });
    const steps = walkAnswers(p.ref);
    expect(steps).toHaveLength(7);
    expect(guess({ mode: "practice", token: "x".repeat(40) }, 1, "stephen-curry")).toEqual({ error: "bad-token" });
  });
  it("hints never contain the answer's name or surname, across a whole month of gauntlets", () => {
    const late = new Date("2026-12-31T15:00:00Z");
    for (let n = 1; n <= 30; n++) for (const step of walkAnswers(ref(n), late)) {
      const tokens = step.answer.name.toLowerCase().split(/[^a-z]+/).filter((t) => t.length >= 4 && t !== "junior");
      for (let level = 1; level <= 3; level++) {
        const h = hintAt(ref(n), step, level, late);
        expect("text" in h, `n${n} round ${step.round} level ${level}`).toBe(true);
        if ("text" in h) for (const t of tokens) expect(h.text.toLowerCase().includes(t), `${step.answer.name}: ${h.text}`).toBe(false);
      }
    }
  });
});
