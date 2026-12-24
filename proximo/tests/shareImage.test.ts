import { describe, expect, it } from "vitest";
import { drawSprite, hostOf, SAFE_BOTTOM, SAFE_TOP, slideData, slideLayout, SLIDE_HEIGHT } from "@/lib/client/shareImage";
import { emptyRound, type GauntletState, type RoundState } from "@/lib/client/gauntletState";
import { PASSED_JERSEY, contrastRatio } from "@/components/arcade/chipColors";
import { teamPalette } from "@/components/arcade/teamColors";
import type { GauntletInfo } from "@/lib/shared/types";
import type { GuessResult } from "@/lib/shared/types";

const guess = (): GuessResult => ({} as GuessResult);
const round = (over: Partial<RoundState>): RoundState => ({ ...emptyRound(), ...over });
const info = (number: number | null): GauntletInfo => ({ number } as GauntletInfo);
const state: GauntletState = {
  current: 8, ledger: null,
  rounds: [
    round({ status: "solved", guesses: [guess()], points: 1000, links: [] }),
    round({ status: "solved", guesses: [guess(), guess(), guess()], points: 800 }),
    round({ status: "solved", guesses: Array.from({ length: 5 }, guess), points: 400 }),
    round({ status: "passed", guesses: [guess(), guess()], points: 0, answer: { franchise: "BOS" } as RoundState["answer"] }),
  ],
};

describe("share image data", () => {
  it("maps a daily result to header, score, grade, squares and counts", () => {
    const data = slideData(info(12), state, "https://playproximo.com");
    expect(data.title).toBe("PROXIMO HOOPS #12");
    expect(data.kicker).toBe("DAILY CHAIN");
    expect(data.points).toBe("2,200");
    expect(data.chips).toHaveLength(7);
    expect(data.chips[3]?.fill).toBe("#8a96c8");
    expect(data.chips.map((chip) => chip.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(data.stats).toBe("11 GUESSES · 0 LINKS");
    expect(data.host).toBe("playproximo.com");
  });
  it("uses preview and random wording instead of a number", () => {
    expect(slideData(info(0), state, "http://localhost:3000").kicker).toBe("PREVIEW CHAIN");
    const random = slideData(info(null), state, "http://localhost:3000");
    expect(random.kicker).toBe("RANDOM CHAIN");
    expect(random.title).toBe("PROXIMO HOOPS");
    expect(random.host).toBe("localhost:3000");
  });
  it("chips use result colours, never team colours, with readable digits and no names", () => {
    const withAnswers: GauntletState = { current: 8, ledger: null, rounds: [
      round({ status: "solved", guesses: [guess()], answer: { name: "Secret Player", franchise: "LAL" } as RoundState["answer"] }),
      round({ status: "passed", guesses: [guess()], answer: { name: "Other Person", franchise: "BOS" } as RoundState["answer"] }),
    ] };
    const data = slideData(info(5), withAnswers, "https://x.com");
    expect(data.chips).toHaveLength(7);
    expect(data.chips[0]?.fill).toBe("#4be38a");
    expect(data.chips[1]?.fill).toBe("#8a96c8");
    expect(data.chips[2]?.fill).toBe("#27418f");
    expect(data.chips.map((chip) => chip.fill)).not.toContain(teamPalette("LAL")[0]);
    expect(data.chips.map((chip) => chip.fill)).not.toContain(teamPalette("BOS")[0]);
    for (const chip of data.chips) expect(contrastRatio(chip.digit, chip.fill)).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(data)).not.toMatch(/Secret|Other Person/);
  });
  it("singular counts", () => {
    const one: GauntletState = { current: 2, ledger: null, rounds: [round({ status: "solved", guesses: [guess()] })] };
    expect(slideData(info(1), one, "https://x.com").stats).toBe("1 GUESS · 0 LINKS");
  });
  it("never includes a player name field", () => {
    const named: GauntletState = { current: 2, ledger: null, rounds: [round({ status: "solved", guesses: [guess()], answer: { name: "Secret Player" } as RoundState["answer"] })] };
    expect(JSON.stringify(slideData(info(3), named, "https://x.com"))).not.toContain("Secret");
  });
  it("hostOf strips protocol and path", () => {
    expect(hostOf("https://playproximo.com/path")).toBe("playproximo.com");
    expect(hostOf("playproximo.com/x")).toBe("playproximo.com");
  });
});

describe("share image layout", () => {
  it("keeps content inside the story safe zones for any logo shape", () => {
    for (const aspect of [0.1, 0.33, 0.6, 2]) {
      const l = slideLayout(aspect);
      expect(l.kickerY).toBeGreaterThanOrEqual(SAFE_TOP);
      expect(l.urlY + l.urlH).toBeLessThanOrEqual(SAFE_BOTTOM);
      expect(l.statsY).toBeLessThan(l.urlY);
      expect(l.squaresY + l.squareSize).toBeLessThan(l.statsY);
      expect(l.urlY + l.urlH).toBeLessThan(SLIDE_HEIGHT);
    }
  });
  it("draws the trophy sprite pixel by pixel", () => {
    const calls: [number, number, number, number][] = [];
    const ctx = { fillStyle: "", fillRect: (x: number, y: number, w: number, h: number): void => { calls.push([x, y, w, h]); } } as unknown as CanvasRenderingContext2D;
    drawSprite(ctx, { name: "t", palette: { Y: "#ffd62e" }, rows: ["Y.", ".Y"] }, 10, 20, 4);
    expect(calls).toEqual([[10, 20, 4, 4], [14, 24, 4, 4]]);
  });
  it("fits seven chips inside the margins", () => {
    const l = slideLayout(0.42);
    expect(7 * l.squareSize + 6 * l.squareGap).toBeLessThanOrEqual(1080 - 144);
  });
});
