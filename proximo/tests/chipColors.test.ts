import { describe, expect, it } from "vitest";
import { CURRENT_JERSEY, LOCKED_JERSEY, PANEL, PASSED_JERSEY, contrastRatio, digitOn, legibleOn, roundJerseys } from "@/components/arcade/chipColors";
import { TEAM_COLORS, teamPalette } from "@/components/arcade/teamColors";
import { emptyRound, type RoundState } from "@/lib/client/gauntletState";
import type { AnswerCard } from "@/lib/shared/types";

const answer = (franchise: string): AnswerCard => ({ id: franchise, name: franchise, years: "", teams: [], college: "", country: "", note: "", franchise, links: [], next: null });
const finished = (status: "solved" | "passed", franchise: string): RoundState => ({ ...emptyRound(), status, answer: answer(franchise) });

describe("round jersey colours", () => {
  it("uses the franchise colour for solved rounds, grey for passes, yellow for the live round and dim blue after", () => {
    const rounds = [finished("solved", "LAL"), finished("passed", "BOS"), emptyRound()];
    const colors = roundJerseys(rounds, 3);
    expect(colors[0]).toBe(teamPalette("LAL")[0]);
    expect(colors[1]).toBe(PASSED_JERSEY);
    expect(colors[2]).toBe(CURRENT_JERSEY);
    expect(colors.slice(3)).toEqual([LOCKED_JERSEY, LOCKED_JERSEY, LOCKED_JERSEY, LOCKED_JERSEY]);
    expect(colors).toHaveLength(7);
  });
  it("matches the old board: the same primary colour the jersey sprites used", () => {
    for (const [franchise, palette] of Object.entries(TEAM_COLORS)) expect(roundJerseys([finished("solved", franchise)], 2)[0]).toBe(palette[0]);
  });
});

describe("contrast", () => {
  it("computes WCAG ratios", () => {
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });
  it("digits stay at 3:1 or better on every jersey fill", () => {
    const fills = [...Object.values(TEAM_COLORS).map((palette) => palette[0]), PASSED_JERSEY, CURRENT_JERSEY, LOCKED_JERSEY, teamPalette("???")[0]];
    for (const fill of fills) expect(contrastRatio(digitOn(fill), fill), fill).toBeGreaterThanOrEqual(3);
  });
  it("names in jersey colours hold 4.5:1 on the navy card, lightened only when needed", () => {
    for (const palette of Object.values(TEAM_COLORS)) expect(contrastRatio(legibleOn(palette[0]), PANEL), palette[0]).toBeGreaterThanOrEqual(4.5);
    expect(legibleOn("#ffd62e")).toBe("#ffd62e");
    expect(legibleOn("#0c2340")).not.toBe("#0c2340");
  });
});
