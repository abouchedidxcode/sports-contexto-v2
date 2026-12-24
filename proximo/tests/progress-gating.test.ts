import { describe, expect, it } from "vitest";
import { carry, guess, hint, newPractice, reveal, resolveGauntlet, secret } from "@/lib/server/gauntlet";
import { issueProof } from "@/lib/server/progress";
import { signRef } from "@/engine/schedule";
import type { GauntletRef } from "@/lib/shared/types";
import { walkAnswers } from "./helpers/walk";

process.env["PROXIMO_EPOCH"] = "2026-11-02";
const NOW = new Date("2026-11-20T15:00:00Z");
const daily = (n: number): GauntletRef => ({ mode: "daily", n });
const proofFor = (ref: GauntletRef, unlocks: number, now: Date = NOW): string => issueProof(ref, unlocks, secret(), "2026-11-20", now) as string;

describe("progress proofs gate every later round", () => {
  it("leaves round 1 open and refuses rounds 2 to 7 without a proof", () => {
    expect("answer" in reveal(daily(5), 1, NOW)).toBe(true);
    expect("level" in hint(daily(5), 1, 1, NOW)).toBe(true);
    expect("carry" in carry(daily(5), 1, NOW)).toBe(true);
    for (let round = 2; round <= 7; round++) {
      expect(reveal(daily(5), round, NOW)).toEqual({ error: "progress-required" });
      expect(hint(daily(5), round, 1, NOW)).toEqual({ error: "progress-required" });
      expect(carry(daily(5), round, NOW)).toEqual({ error: "progress-required" });
      expect(guess(daily(5), round, "stephen-curry", NOW)).toEqual({ error: "progress-required" });
    }
  });

  it("hands out the next proof only when a round is solved or passed", () => {
    const wrong = guess(daily(5), 1, "stephen-curry", NOW);
    if (!("solved" in wrong)) throw new Error("no guess result");
    if (!wrong.solved) expect(wrong.proof).toBeUndefined();
    const passed = reveal(daily(5), 1, NOW);
    if (!("answer" in passed)) throw new Error("no reveal");
    expect(typeof passed.proof).toBe("string");
    const solved = guess(daily(5), 1, passed.answer.id, NOW);
    expect("proof" in solved && typeof solved.proof === "string").toBe(true);
  });

  it("a proof opens exactly the next round, not later ones", () => {
    const first = reveal(daily(5), 1, NOW);
    if (!("proof" in first)) throw new Error("no proof");
    expect("answer" in reveal(daily(5), 2, NOW, first.proof)).toBe(true);
    expect(reveal(daily(5), 3, NOW, first.proof)).toEqual({ error: "progress-required" });
    expect(hint(daily(5), 3, 1, NOW, first.proof)).toEqual({ error: "progress-required" });
  });

  it("walks all seven rounds in order and issues no proof after the last", () => {
    const steps = walkAnswers(daily(6), NOW);
    expect(steps.map((s) => s.round)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const last = steps[6];
    const out = reveal(daily(6), 7, NOW, last?.proof);
    expect("answer" in out && out.proof === undefined).toBe(true);
  });

  it("a proof is bound to its own gauntlet and kind", () => {
    const other = proofFor(daily(4), 7);
    expect(reveal(daily(5), 2, NOW, other)).toEqual({ error: "progress-required" });
    const practice = newPractice(() => 0.21);
    expect(reveal(practice.ref, 2, NOW, other)).toEqual({ error: "progress-required" });
    const own = proofFor(practice.ref, 7);
    expect("answer" in reveal(practice.ref, 7, NOW, own)).toBe(true);
    expect(reveal(daily(5), 2, NOW, own)).toEqual({ error: "progress-required" });
  });

  it("rejects tampered, garbage, expired and non-proof tokens", () => {
    const good = proofFor(daily(5), 3);
    const tampered = `${good.slice(0, -2)}${good.endsWith("AA") ? "BB" : "AA"}`;
    expect(reveal(daily(5), 2, NOW, tampered)).toEqual({ error: "progress-required" });
    expect(reveal(daily(5), 2, NOW, "x".repeat(40))).toEqual({ error: "progress-required" });
    const later = new Date(NOW.getTime() + 15 * 24 * 3_600_000);
    expect(reveal(daily(5), 2, later, good)).toEqual({ error: "progress-required" });
    const practiceToken = signRef({ s: "seed" }, secret());
    expect(reveal(daily(5), 2, NOW, practiceToken)).toEqual({ error: "progress-required" });
  });

  it("a proof cannot be used as a practice token", () => {
    const proof = proofFor(daily(5), 3);
    expect(resolveGauntlet({ mode: "practice", token: proof })).toEqual({ error: "bad-token" });
  });

  it("practice proofs expire with the practice token", () => {
    const practice = newPractice(() => 0.55);
    const proof = proofFor(practice.ref, 4);
    expect("answer" in reveal(practice.ref, 4, NOW, proof)).toBe(true);
    const next = new Date(NOW.getTime() + 25 * 3_600_000);
    expect(reveal(practice.ref, 4, next, proof)).toEqual({ error: "progress-required" });
  });

  it("error replies never contain an answer", () => {
    const out = JSON.stringify(reveal(daily(5), 4, NOW));
    expect(out).toBe('{"error":"progress-required"}');
  });
});
