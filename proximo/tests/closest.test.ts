import { describe, expect, it } from "vitest";
import { closestGuess } from "@/lib/client/closest";

describe("closestGuess", () => {
  it("returns null for no guesses", () => expect(closestGuess([])).toBeNull());
  it("picks the lowest rank", () => {
    expect(closestGuess([{ guessName: "A", rank: 50 }, { guessName: "B", rank: 7 }, { guessName: "C", rank: 300 }])).toEqual({ name: "B", rank: 7 });
  });
  it("keeps the earliest guess on a tie", () => {
    expect(closestGuess([{ guessName: "A", rank: 9 }, { guessName: "B", rank: 9 }])).toEqual({ name: "A", rank: 9 });
  });
});
