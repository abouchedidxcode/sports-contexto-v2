import { describe, expect, it } from "vitest";
import { answerViewOf, chainOf, gateRound, gateState, guessViewOf, pickOf, roundViewOf, type Shown } from "@/collage/app/convert";
import { answerOf, guessOf, hintOf, lookup, roundOf, stateOf } from "./bench/players";

const every = <T>(...lists: readonly T[][]): T[][] => lists.reduce<T[][]>((rows, list) => rows.flatMap((row) => list.map((item) => [...row, item])), [[]]);

describe("what the interface is told before the stage has shown it", () => {
  it("never holds an unseen guess, an unseen hint or anything about the answer", () => {
    for (const [guesses = 0, hints = 0, seenGuesses = 0, seenHints = 0] of every([0, 1, 3], [0, 1, 4], [0, 1, 2, 3], [0, 1, 2, 4])) {
      for (const status of ["playing", "solved", "passed"] as const) {
        const shown: Shown = { guesses: seenGuesses, hints: seenHints, named: false, settled: false };
        const gated = gateRound(roundOf({ guesses, hints, status, round: 3 }), shown);
        const told = JSON.stringify(gated);
        const about = `${status}, ${guesses} guesses with ${seenGuesses} seen, ${hints} hints with ${seenHints} seen`;
        expect(told, about).not.toMatch(/secret/i);
        expect(told, about).not.toContain("clue for round 4");
        expect(told, about).not.toContain("era of round 4");
        for (let nth = seenGuesses + 1; nth <= guesses; nth++) expect(told, about).not.toContain(`guess ${nth}`);
        for (let nth = seenHints + 1; nth <= hints; nth++) expect(told, about).not.toContain(`hint ${nth}`);
        expect(gated.guesses.length).toBe(Math.min(guesses, seenGuesses));
        expect(gated.hints.length).toBe(Math.min(hints, seenHints));
        expect([gated.status, gated.points, gated.foresight, gated.early]).toEqual(["playing", 0, 0, 0]);
      }
    }
  });

  it("does not say that a later player was called, which would tell that the round is over", () => {
    const gated = gateRound(roundOf({ guesses: 2, status: "solved", round: 2 }), { guesses: 2, hints: 1, named: false, settled: false });
    expect(gated.guesses.some((guess) => guess.solved || guess.rank === 1)).toBe(false);
  });

  it("tells everything once the name is uncovered", () => {
    const round = roundOf({ guesses: 2, hints: 2, status: "solved", round: 2 });
    expect(gateRound(round, { guesses: 0, hints: 0, named: true, settled: false })).toBe(round);
  });

  it("holds back only the round being played and changes nothing in the real state", () => {
    const state = stateOf(roundOf({ status: "solved", round: 1 }), roundOf({ guesses: 2, status: "passed", round: 2 }));
    const before = JSON.stringify(state);
    const gated = gateState(state, { guesses: 1, hints: 0, named: false, settled: false });
    expect(gated.rounds[0]).toBe(state.rounds[0]);
    expect(JSON.stringify(gated.rounds[1])).not.toContain("Secret Player 2");
    expect(JSON.stringify(state)).toBe(before);
    expect(gateState({ ...state, current: 8 }, { guesses: 0, hints: 0, named: false, settled: false }).rounds).toBe(state.rounds);
  });
});

describe("what the stage is told", () => {
  it("knows a guess by its order and whether it was the closest at that moment, never by what came later", () => {
    const guesses = [guessOf(1, 300), guessOf(2, 40, { fits: [0, 1] }), guessOf(3, 90), guessOf(4, 3)];
    const views = guesses.map((_, at) => guessViewOf(guesses, at, lookup));
    expect(views.map(({ order, best, fits }) => [order, best, fits])).toEqual([[1, true, 0], [2, true, 2], [3, false, 0], [4, true, 0]]);
    expect(views[0]).toEqual(expect.objectContaining({ id: "guess-number-1", name: "Guess Number 1", team: "BOS", group: "G", rank: 300, zone: "far" }));
    expect(guessViewOf(guesses.slice(0, 1), 0, lookup)).toEqual(views[0]);
  });

  it("says nothing about an answer while the round is played", () => {
    expect(answerViewOf(roundOf({ guesses: 3 }), 2, lookup)).toBeNull();
    expect(answerViewOf(undefined, 2, lookup)).toBeNull();
    expect(answerViewOf({ ...roundOf(), answer: answerOf(1) }, 1, lookup)).toBeNull();
    const view = roundViewOf(stateOf(roundOf({ guesses: 2, hints: 2 })), lookup);
    expect(view.answer).toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/secret/i);
  });

  it("keeps the solving guess off the court and gives points and tier only for a solve", () => {
    const solved = roundViewOf(stateOf(roundOf({ guesses: 2, status: "solved" })), lookup);
    expect(solved.guesses.map(({ id }) => id)).toEqual(["guess-number-1", "guess-number-2"]);
    expect(solved.answer).toEqual(expect.objectContaining({ how: "solved", points: 220, tier: "SWISH", foresight: 2, team: "LAL", round: 1 }));
    const passed = roundViewOf(stateOf(roundOf({ guesses: 1, status: "passed" })), lookup);
    expect(passed.answer).toEqual(expect.objectContaining({ how: "passed", tier: null, foresight: 0 }));
  });

  it("strings the chain together from finished rounds before this one only", () => {
    const state = stateOf(roundOf({ status: "solved", round: 1 }), roundOf({ status: "passed", round: 2 }), roundOf({ guesses: 1, round: 3 }));
    expect(roundViewOf(state, lookup).chain.map(({ id, how }) => [id, how])).toEqual([["secret-player-1", "solved"], ["secret-player-2", "passed"]]);
    expect(chainOf(state, lookup, 2).map(({ id }) => id)).toEqual(["secret-player-1"]);
  });

  it("falls back to what it was given for somebody who is not in the name list", () => {
    expect(pickOf("nobody-here", "Nobody Here", lookup, "NYK")).toEqual({ id: "nobody-here", name: "Nobody Here", team: "NYK", group: "F" });
  });

  it("counts a hint that came with the clue as free", () => {
    expect(hintOf(1).level).toBe(1);
    const view = roundViewOf(stateOf(roundOf({ hints: 2, status: "solved" })), lookup);
    expect(view.answer?.tier).toBe("BUCKET");
  });
});
