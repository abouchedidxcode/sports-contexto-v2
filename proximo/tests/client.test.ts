import { describe, expect, it } from "vitest";
import { parseSavedGauntlet } from "@/lib/client/gauntletValidate";
import { advance, applyGuess, withCarry, type RoundState, applyHint, applyPass, breakdown, clearedCount, currentRound, emptyGauntlet, clockHints, isComplete, nextHintLevel, totalPoints } from "@/lib/client/gauntletState";
import { effectiveStreak, emptyStats, recordGauntlet } from "@/lib/client/stats";
import { isAnswer, parseStats } from "@/lib/client/validate";
import { shareText } from "@/lib/client/share";
import { searchPlayers, foldForSearch, type SearchItem } from "@/lib/shared/search";
import type { AnswerCard, CarryDTO, GauntletInfo, GuessResult, HintResult } from "@/lib/shared/types";

const answer: AnswerCard = { id: "a", name: "A", years: "2000-2010", teams: ["Lakers"], college: null, country: null, note: "", franchise: "LAL", links: [], next: null };
const guess = (id: string, rank: number, solved = false): GuessResult => ({ guessId: id, guessName: id, rank, zone: solved ? "target" : "far", reasons: [], solved, ...(solved ? { answer } : {}) });
const hint = (level: number): HintResult => ({ level, label: `H${level}`, text: "t" });

describe("gauntlet state machine", () => {
  it("scores a clean first-guess solve and moves on", () => {
    let s = applyGuess(emptyGauntlet(), guess("x", 1, true));
    expect(currentRound(s)?.status).toBe("solved");
    expect(totalPoints(s)).toBe(220);
    s = advance(s);
    expect(s.current).toBe(2);
    expect(currentRound(s)?.guesses).toHaveLength(0);
  });
  it("never ends the run: unlimited guesses, a rough round only lowers its own points", () => {
    let s = emptyGauntlet();
    for (let i = 0; i < 60; i++) s = applyGuess(s, guess(`g${i}`, 500 + i));
    expect(currentRound(s)?.status).toBe("playing");
    s = applyGuess(s, guess("win", 1, true));
    expect(totalPoints(s)).toBe(220); // guesses alone never cost points: only clock hints do
    expect(advance(s).current).toBe(2);
  });
  it("blocks duplicate guesses and guesses after the round is cleared", () => {
    let s = applyGuess(emptyGauntlet(), guess("x", 40));
    expect(applyGuess(s, guess("x", 40))).toBe(s);
    s = applyGuess(s, guess("y", 1, true));
    expect(applyGuess(s, guess("z", 30))).toBe(s);
  });
  it("each clock hint moves the player down one tier; the free round 1 era line does not count", () => {
    let s = withCarry(emptyGauntlet(), { round: 1, links: [], context: "1990s guard" });
    expect(clockHints(currentRound(s) as RoundState)).toBe(0);
    s = applyHint(s, hint(2));
    s = applyHint(s, hint(3));
    expect(clockHints(currentRound(s) as RoundState)).toBe(2);
    expect(nextHintLevel(currentRound(s) as RoundState)).toBe(4);
    s = applyGuess(s, guess("x", 1, true));
    expect(totalPoints(s)).toBe(80);
    expect(breakdown(currentRound(s) as RoundState)).toContain("WORKED IT");
  });
  it("a hint taken early scores the same as one dropped by the clock", () => {
    let s = applyHint(emptyGauntlet(), hint(1));
    s = applyGuess(s, guess("x", 1, true));
    expect(totalPoints(s)).toBe(130);
  });
  it("a pass scores zero, reveals, and still advances", () => {
    let s = applyPass(emptyGauntlet(), answer);
    expect(currentRound(s)?.status).toBe("passed");
    expect(breakdown(currentRound(s) as never)).toContain("Passed");
    s = advance(s);
    expect(s.current).toBe(2);
    expect(totalPoints(s)).toBe(0);
  });
  it("completes after seven cleared rounds", () => {
    let s = emptyGauntlet();
    for (let r = 0; r < 7; r++) { s = applyGuess(s, guess(`w${r}`, 1, true)); s = advance(s); }
    expect(isComplete(s)).toBe(true);
    expect(clearedCount(s)).toBe(7);
    expect(totalPoints(s)).toBe(1540);
  });
});

describe("saved gauntlet validation", () => {
  const good = (): unknown => JSON.parse(JSON.stringify(applyGuess(emptyGauntlet(), guess("x", 1, true))));
  it("rescores a save from the v2 scale by its hints", () => {
    const old = { rounds: [{ guesses: [guess("x", 1, true)], hints: [hint(1)], freeHintUsed: false, status: "solved", points: 350, answer, carry: null, carryFree: false }, { guesses: [], hints: [], status: "playing", points: 0, answer: null }], current: 2 };
    const parsed = parseSavedGauntlet(JSON.parse(JSON.stringify(old)));
    expect(parsed?.rounds[0]?.points).toBe(130);
    expect(totalPoints(parsed as never)).toBe(130);
  });
  it("accepts a real saved run and rejects wrong shapes", () => {
    expect(parseSavedGauntlet(good())?.current).toBe(1);
    for (const bad of [null, {}, [], "x", { rounds: [], current: 1 }, { rounds: [{}], current: 1 }, { rounds: [{ guesses: [], hints: [], status: "solved", points: 5, answer: null }], current: 1 }, { rounds: [{ guesses: [], hints: [], status: "playing", points: 0, answer: null }], current: 9 }]) expect(parseSavedGauntlet(bad)).toBeNull();
  });
  it("rejects inconsistent progress (a cleared round missing while current is ahead)", () => {
    const s = { rounds: [{ guesses: [], hints: [], status: "playing", points: 0, answer: null, freeHintUsed: false }, { guesses: [], hints: [], status: "playing", points: 0, answer: null, freeHintUsed: false }], current: 2 };
    expect(parseSavedGauntlet(s)).toBeNull();
  });
});

describe("stats", () => {
  it("counts consecutive daily completions, tracks best score and bands", () => {
    let s = emptyStats();
    s = recordGauntlet(s, { dailyNumber: 5, score: 850 });
    s = recordGauntlet(s, { dailyNumber: 6, score: 1040 });
    expect(s.streak).toBe(2);
    expect(s.bestScore).toBe(1040);
    expect(s.scored).toBe(2);
    expect(s.grades["ALL-STAR"]).toBe(1);
    expect(s.grades["THOUSAND CLUB"]).toBe(1);
    s = recordGauntlet(s, { dailyNumber: 9, score: 400 });
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
  });
  it("does not show a stale streak for a lapsed player, and sanitises storage", () => {
    expect(effectiveStreak({ ...emptyStats(), streak: 7, lastCompletedDaily: 1 }, 5)).toBe(0);
    expect(effectiveStreak({ ...emptyStats(), streak: 7, lastCompletedDaily: 4 }, 5)).toBe(7);
    const s = parseStats({ completed: "x", streak: -3, bestScore: NaN, grades: { ROOKIE: "a", ok: 2 } });
    expect(Object.values({ a: s.completed, b: s.streak, c: s.bestScore }).every((n) => Number.isFinite(n) && n >= 0)).toBe(true);
    expect(parseStats(null)).toEqual(emptyStats());
  });
  it("keeps streaks from a v2 record but resets its old-scale scores", () => {
    const old = parseStats({ completed: 9, streak: 4, bestStreak: 6, lastCompletedDaily: 30, bestScore: 4200, totalScore: 30000, grades: { LEGEND: 3 } });
    expect([old.completed, old.streak, old.bestStreak, old.lastCompletedDaily]).toEqual([9, 4, 6, 30]);
    expect([old.bestScore, old.totalScore, old.scored]).toEqual([0, 0, 0]);
    expect(old.grades).toEqual({});
    const fresh = parseStats({ completed: 2, streak: 2, bestStreak: 2, lastCompletedDaily: 31, bestScore: 96, totalScore: 170, scored: 2, grades: { "ALL-STAR": 2 }, scale: 2 });
    expect([fresh.bestScore, fresh.totalScore, fresh.scored]).toEqual([960, 1700, 2]);
    expect(fresh.grades).toEqual({ "ALL-STAR": 2 });
  });
  it("migrates scale 2 scores x10, renames HUNDRED CLUB, and keeps scale 3 as stored", () => {
    const two = parseStats({ completed: 5, streak: 3, bestStreak: 4, lastCompletedDaily: 40, bestScore: 112, totalScore: 400, scored: 5, grades: { "HUNDRED CLUB": 1, BENCH: 2 }, scale: 2 });
    expect([two.completed, two.streak, two.bestStreak, two.lastCompletedDaily]).toEqual([5, 3, 4, 40]);
    expect([two.bestScore, two.totalScore, two.scored]).toEqual([1120, 4000, 5]);
    expect(two.grades).toEqual({ BENCH: 2, "THOUSAND CLUB": 1 });
    const three = parseStats({ completed: 1, streak: 1, bestStreak: 1, lastCompletedDaily: 41, bestScore: 1120, totalScore: 1120, scored: 1, grades: { "THOUSAND CLUB": 1 }, scale: 3 });
    expect([three.bestScore, three.totalScore, three.scored]).toEqual([1120, 1120, 1]);
    expect(three.grades).toEqual({ "THOUSAND CLUB": 1 });
  });
});

describe("share text", () => {
  const info = { number: 6, ref: { mode: "daily", n: 6 }, rounds: [] } as unknown as GauntletInfo;
  it("is spoiler-free: number, score, grade, one square per round, url", () => {
    let s = emptyGauntlet();
    s = applyGuess(s, guess("a1", 1, true)); s = advance(s);
    s = applyPass(s, answer); s = advance(s);
    const t = shareText(info, s, "https://example.test");
    expect(t).toContain("PROXIMO HOOPS #6");
    expect(t).toMatch(/220 PTS · BENCH/);
    expect(t).toContain("https://example.test");
    expect(Array.from(t.split("\n")[2] ?? "")).toHaveLength(2);
    expect(t).not.toMatch(/\bA\b|Lakers/);
  });
});

const item = (n: string, aliases: string[] = []): SearchItem => {
  const f = (s: string): string => foldForSearch(s);
  const plain = (s: string): string => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const prim = [...new Set([f(n), plain(n)])];
  return { id: n, n, q: [...prim, ...aliases.map(f)].join("|"), p: prim.length, y: [2000, 2010], t: "LAL", g: "G", w: 50 };
};
const ITEMS = [item("Karl-Anthony Towns", ["KAT"]), item("Shaquille O'Neal", ["Shaq"]), item("Shai Gilgeous-Alexander", ["SGA"]), item("P.J. Tucker"), item("De'Aaron Fox"), item("Kareem Abdul-Jabbar"), item("Luka Dončić")];
describe("search folding", () => {
  for (const [q, want] of [["karl anthony towns", "Karl-Anthony Towns"], ["gilgeous alexander", "Shai Gilgeous-Alexander"], ["alexander", "Shai Gilgeous-Alexander"], ["abdul jabbar", "Kareem Abdul-Jabbar"], ["pj tucker", "P.J. Tucker"], ["deaaron", "De'Aaron Fox"], ["oneal", "Shaquille O'Neal"], ["doncic", "Luka Dončić"], ["kat", "Karl-Anthony Towns"]] as const) {
    it(`"${q}" finds ${want}`, () => expect(searchPlayers(ITEMS, q)[0]?.n).toBe(want));
  }
});

describe("saved answer validation", () => {
  it("accepts a well-formed answer card", () => expect(isAnswer(answer)).toBe(true));
  it("rejects non-string team entries and a missing franchise", () => {
    expect(isAnswer({ ...answer, teams: [{ toString: 1 }] })).toBe(false);
    expect(isAnswer({ ...answer, franchise: undefined })).toBe(false);
  });
});

describe("connected 7 round state", () => {
  const carry = (round: number, context = ""): CarryDTO => ({ round, context, links: [{ kind: "teammates", text: "Teammates with A (Lakers 2000–04)", withRound: round - 1, withName: "A", withFranchise: "LAL" }] });
  const solved = (nextCarry: CarryDTO | null): GuessResult => ({ ...guess("x", 1, true), answer: { ...answer, links: [], next: nextCarry } });

  it("carries the next round's clue from the solved answer into the new round", () => {
    let s = applyGuess(emptyGauntlet(), solved(carry(2)));
    expect(currentRound(s)?.nextCarry?.round).toBe(2);
    s = advance(s);
    expect(currentRound(s)?.carry?.links[0]?.withName).toBe("A");
    expect(currentRound(s)?.hints).toHaveLength(0);
  });
  it("the opener's free era-and-role line is hint 1, costs nothing, and the next hint is level 2", () => {
    const s = withCarry(emptyGauntlet(), carry(1, "A guard who debuted in the 2000s."));
    const r = currentRound(s) as RoundState;
    expect(r.hints.map((h) => h.level)).toEqual([1]);
    expect(clockHints(r)).toBe(0);
    expect(nextHintLevel(r)).toBe(2);
    const done = applyGuess(s, solved(null));
    expect(currentRound(done)?.points).toBe(220);
  });
  it("a later round's carry brings the same free era-and-role hint 1: link and era open together, three clock hints remain", () => {
    const first = applyGuess(emptyGauntlet(), solved(carry(2, "A power forward who debuted in the late 1990s.")));
    const r = currentRound(advance(first)) as RoundState;
    expect(r.carryFree).toBe(true);
    expect(r.hints.map((h) => h.level)).toEqual([1]);
    expect(clockHints(r)).toBe(0);
    expect(nextHintLevel(r)).toBe(2);
    let s = advance(first);
    for (const level of [2, 3, 4]) s = applyHint(s, hint(level));
    expect(clockHints(currentRound(s) as RoundState)).toBe(3);
    expect(nextHintLevel(currentRound(s) as RoundState)).toBeNull();
  });
  it("only fills a missing carry for the round it belongs to", () => {
    const s = withCarry(emptyGauntlet(), carry(3));
    expect(currentRound(s)?.carry).toBeNull();
  });
  it("saved runs keep their carry and links, and older saves without them still load", () => {
    const s = withCarry(emptyGauntlet(), carry(1, "Context."));
    expect(parseSavedGauntlet(JSON.parse(JSON.stringify(s)))?.rounds[0]?.carry?.context).toBe("Context.");
    const legacy = JSON.parse(JSON.stringify(emptyGauntlet())) as { rounds: Record<string, unknown>[] };
    for (const key of ["carry", "carryFree", "links", "nextCarry"]) delete legacy.rounds[0]?.[key];
    const loaded = parseSavedGauntlet(legacy);
    expect(loaded?.rounds[0]?.carry).toBeNull();
    expect(loaded?.rounds[0]?.links).toEqual([]);
  });
  it("rejects a malformed carry instead of trusting it", () => {
    const bad = JSON.parse(JSON.stringify(withCarry(emptyGauntlet(), carry(1, "x")))) as { rounds: { carry: unknown }[] };
    bad.rounds[0]!.carry = { round: 1, context: 5, links: "nope" };
    expect(parseSavedGauntlet(bad)?.rounds[0]?.carry ?? null).toBeNull();
  });
  it("a pass keeps the chain going: the answer, its links and the next clue are recorded", () => {
    const s = applyPass(emptyGauntlet(), { ...answer, links: [], next: carry(2) });
    expect(currentRound(s)?.status).toBe("passed");
    expect(advance(s).rounds[1]?.carry?.round).toBe(2);
  });
});

describe("progress proofs in the client state", () => {
  const PROOF_TWO = "proof-for-round-two-0123456789";
  const PROOF_THREE = "proof-for-round-three-012345678";

  it("a solved guess stores the next proof and advance hands it to the next round", () => {
    const solved: GuessResult = { ...guess("x", 1, true), proof: PROOF_TWO };
    let s = applyGuess(emptyGauntlet(), solved);
    expect(currentRound(s)?.nextProof).toBe(PROOF_TWO);
    s = advance(s);
    expect(currentRound(s)?.proof).toBe(PROOF_TWO);
    expect(currentRound(s)?.nextProof).toBeNull();
  });
  it("a pass stores the proof from the reveal", () => {
    let s = applyPass(emptyGauntlet(), answer, PROOF_TWO);
    s = advance(s);
    expect(currentRound(s)?.proof).toBe(PROOF_TWO);
  });
  it("round 1 needs no proof", () => {
    expect(currentRound(emptyGauntlet())?.proof).toBeNull();
  });
  it("proofs survive a save and load, and junk values are dropped", () => {
    let s = applyPass(emptyGauntlet(), answer, PROOF_TWO);
    s = advance(s);
    s = applyPass(s, answer, PROOF_THREE);
    const loaded = parseSavedGauntlet(JSON.parse(JSON.stringify(s)));
    expect(loaded?.rounds[1]?.proof).toBe(PROOF_TWO);
    expect(loaded?.rounds[1]?.nextProof).toBe(PROOF_THREE);
    const junk = JSON.parse(JSON.stringify(s)) as { rounds: { proof: unknown }[] };
    junk.rounds[1]!.proof = 42;
    expect(parseSavedGauntlet(junk)?.rounds[1]?.proof).toBeNull();
  });
});

describe("round breakdown wording", () => {
  it("never claims a free hint when none was paid for", async () => {
    const { breakdown } = await import("@/lib/client/gauntletState");
    const round = { status: "solved", guesses: [{}], hints: [], hintsPaid: 0 } as unknown as Parameters<typeof breakdown>[0];
    expect(breakdown(round)).not.toContain("free hint");
  });
});
