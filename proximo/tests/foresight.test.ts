import { describe, expect, it } from "vitest";
import { guess, reveal, secret } from "@/lib/server/gauntlet";
import { calledIn, markGuess, readLedger, sealLedger } from "@/lib/server/foresight";
import { FORESIGHT_BONUS, FORESIGHT_MIN_AHEAD, MAX_SCORE, MAX_TOTAL } from "@/engine/scoring";
import type { GauntletRef, GuessResult } from "@/lib/shared/types";
import { walkAnswers } from "./helpers/walk";

process.env["PROXIMO_EPOCH"] = "2026-11-02";
const NOW = new Date("2026-11-20T15:00:00Z");
const TODAY = "2026-11-20";
const ref: GauntletRef = { mode: "daily", n: 9 };
const steps = walkAnswers(ref, NOW);
const ids = steps.map((s) => s.answer.id);
const ok = (out: ReturnType<typeof guess>): GuessResult => { if ("error" in out) throw new Error(out.error); return out; };

describe("Foresight ledger (D50)", () => {
  it("marks a later answer only when it is at least two players ahead, and the first call stands", () => {
    let marks = "0000000";
    marks = markGuess(marks, ids, 1, ids[1] as string);
    expect(marks).toBe("0000000");
    marks = markGuess(marks, ids, 1, ids[3] as string);
    expect(calledIn(marks, 4)).toBe(1);
    expect(markGuess(marks, ids, 2, ids[3] as string)).toBe(marks);
    expect(FORESIGHT_MIN_AHEAD).toBe(2);
  });

  it("reads a forged, expired or other-gauntlet ledger as empty", () => {
    const sealed = sealLedger(ref, "0001000", secret(), TODAY, NOW);
    expect(readLedger(ref, sealed, secret(), TODAY, NOW)).toBe("0001000");
    expect(readLedger({ mode: "daily", n: 10 }, sealed, secret(), TODAY, NOW)).toBe("0000000");
    expect(readLedger(ref, sealed.slice(0, -2) + "AA", secret(), TODAY, NOW)).toBe("0000000");
    expect(readLedger(ref, sealed, secret(), TODAY, new Date(NOW.getTime() + 40 * 86_400_000))).toBe("0000000");
    expect(readLedger(ref, undefined, secret(), TODAY, NOW)).toBe("0000000");
  });

  it("returns a ledger of the same length on every guess, so a response never hints at a later answer", () => {
    const miss = ok(guess(ref, 1, ids[1] === "stephen-curry" ? "lebron-james" : "stephen-curry", NOW));
    const early = ok(guess(ref, 1, ids[3] as string, NOW, undefined, miss.ledger));
    expect(miss.ledger).toBeTruthy();
    expect(early.ledger?.length).toBe(miss.ledger?.length);
    expect(early.foresight).toBeUndefined();
    expect(Object.keys(early).sort()).toEqual(Object.keys(miss).sort());
  });

  it("credits the round where the player was called, on the solve that finds him", () => {
    const early = ok(guess(ref, 1, ids[3] as string, NOW));
    let ledger = early.ledger;
    for (const step of steps.slice(0, 3)) ledger = ok(guess(ref, step.round, step.answer.id, NOW, step.proof, ledger)).ledger;
    const solved = ok(guess(ref, 4, ids[3] as string, NOW, steps[3]?.proof, ledger));
    expect(solved.solved).toBe(true);
    expect(solved.foresight).toBe(1);
  });

  it("tells you at the end of the round how many guesses turn up later, never which, on a solve or a pass", () => {
    const a = ok(guess(ref, 1, ids[3] as string, NOW));
    const b = ok(guess(ref, 1, ids[5] as string, NOW, undefined, a.ledger));
    const c = ok(guess(ref, 1, ids[1] as string, NOW, undefined, b.ledger));
    const solved = ok(guess(ref, 1, ids[0] as string, NOW, undefined, c.ledger));
    expect(solved.early).toBe(2);
    for (const later of [ids[3], ids[5]]) expect(JSON.stringify(solved), "never names which guess").not.toContain(`"${later}"`);
    const passed = reveal(ref, 1, NOW, undefined, c.ledger);
    expect("answer" in passed && passed.early).toBe(2);
    const quiet = reveal(ref, 1, NOW);
    expect("early" in quiet).toBe(false);
  });

  it("gives nothing for the very next player or without the ledger", () => {
    const next = ok(guess(ref, 1, ids[1] as string, NOW));
    const solvedOne = ok(guess(ref, 1, ids[0] as string, NOW, undefined, next.ledger));
    expect(ok(guess(ref, 2, ids[1] as string, NOW, steps[1]?.proof, solvedOne.ledger)).foresight).toBeUndefined();
    expect(ok(guess(ref, 4, ids[3] as string, NOW, steps[3]?.proof)).foresight).toBeUndefined();
  });

  it("keeps analytics bounds above the best possible night", () => {
    expect(MAX_SCORE).toBe(MAX_TOTAL + FORESIGHT_BONUS * 5);
  });
});

describe("Foresight on the client (D50)", () => {
  it("pays the bonus only on the later solve (the heads-up round scores normally), and keeps it through a reload", async () => {
    const { applyGuess, emptyGauntlet, foresightCount, totalPoints } = await import("@/lib/client/gauntletState");
    const { parseSavedGauntlet } = await import("@/lib/client/gauntletValidate");
    const { shareText } = await import("@/lib/client/share");
    const base = { ...emptyGauntlet(), current: 4, rounds: [] as ReturnType<typeof emptyGauntlet>["rounds"] };
    const done = (id: string) => ({ ...emptyGauntlet().rounds[0]!, status: "solved" as const, points: 220, answer: { ...steps[0]!.answer, id } });
    const state = { ...base, rounds: [done(ids[0]!), done(ids[1]!), done(ids[2]!), emptyGauntlet().rounds[0]!] };
    const solve: GuessResult = { guessId: ids[3]!, guessName: "X", rank: 1, zone: "target", reasons: [], solved: true, answer: steps[3]!.answer, foresight: 1, early: 1, ledger: "L".repeat(40) };
    const next = applyGuess(state, solve);
    const r4 = next.rounds[3]!;
    expect(r4.foresight).toBe(1);
    expect(r4.early).toBe(1);
    expect(r4.points).toBe(220 + FORESIGHT_BONUS);
    const { applyPass } = await import("@/lib/client/gauntletState");
    const passed = applyPass(state, steps[3]!.answer, null, 2).rounds[3]!;
    expect(passed.points).toBe(0);
    expect(passed.early).toBe(2);
    const headsUp = applyGuess(state, { ...solve, foresight: undefined, early: 1 }).rounds[3]!;
    expect(headsUp.points).toBe(220);
    expect(next.ledger).toBe("L".repeat(40));
    expect("ledger" in (r4.guesses[0] as object)).toBe(false);
    expect(foresightCount(next)).toBe(1);
    const reloaded = parseSavedGauntlet(JSON.parse(JSON.stringify(next)));
    expect(reloaded?.rounds[3]?.points).toBe(220 + FORESIGHT_BONUS);
    expect(reloaded?.ledger).toBe("L".repeat(40));
    expect(totalPoints(reloaded!)).toBe(3 * 220 + 220 + FORESIGHT_BONUS);
    const info = { ref, number: 9, date: TODAY, rounds: [], hintCount: 4, shotClockSeconds: 24, nextResetIso: null };
    expect(shareText(info, next, "https://playproximo.com")).toContain("1 foresight");
  });
});
