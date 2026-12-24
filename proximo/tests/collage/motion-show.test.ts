import { describe, expect, it } from "vitest";
import type { Zone } from "@/lib/shared/types";
import { answer, createBench, guess, pick, round, type Bench } from "./motionBench";

async function onTheCourt(options: Parameters<typeof createBench>[0] = {}): Promise<Bench> {
  const bench = createBench(options);
  const opened = bench.send({ type: "open", round: round(1) });
  await bench.until(() => opened.doneAt() !== null);
  return bench;
}
const beatsOf = (bench: Bench): string[] => bench.director.beats.map(({ beat }) => beat);

describe("the show against the feel table", () => {
  it("opens the court in under 2.5 seconds", async () => {
    const bench = createBench();
    const covered = bench.send({ type: "cover", chain: [] });
    await bench.until(() => covered.doneAt() !== null);
    const from = bench.time;
    const opened = bench.send({ type: "open", round: round(1) });
    await bench.until(() => opened.doneAt() !== null);
    expect(bench.time - from).toBeLessThan(2.1);
    expect(beatsOf(bench)).toContain("opened");
  });

  it.each<[Zone, number]>([["rim", 4], ["paint", 9], ["midrange", 30], ["three", 80], ["deep", 300], ["far", 900]])("lands a guess in the %s zone 450 to 900 ms after the reply", async (zone, rank) => {
    const bench = await onTheCourt();
    bench.send({ type: "throw", pick: pick("someone") });
    await bench.run(0.05);
    const from = bench.time;
    const landed = bench.send({ type: "land", guess: guess("someone", rank, zone) });
    await bench.until(() => landed.shownAt() !== null);
    const took = (landed.shownAt() ?? 0) - from;
    expect(took).toBeGreaterThan(0.45);
    expect(took).toBeLessThan(0.9);
    await bench.until(() => landed.doneAt() !== null);
    expect(bench.clock.rate).toBe(1);
  });

  it.each([1, 4, 7])("uncovers the name 1.2 to 2 s after the hit and ends after 3.5 to 5 s, in round %i", async (index) => {
    const bench = createBench();
    const opened = bench.send({ type: "open", round: round(index) });
    await bench.until(() => opened.doneAt() !== null);
    bench.send({ type: "throw", pick: pick("star") });
    await bench.run(0.3);
    const solved = bench.send({ type: "reveal", answer: answer("star", index) });
    await bench.until(() => beatsOf(bench).includes("impact"));
    const hit = bench.time;
    await bench.until(() => solved.doneAt() !== null);
    expect((solved.shownAt() ?? 0) - hit).toBeGreaterThan(1.2);
    expect((solved.shownAt() ?? 0) - hit).toBeLessThan(2);
    expect((solved.doneAt() ?? 0) - hit).toBeGreaterThan(3.5);
    expect((solved.doneAt() ?? 0) - hit).toBeLessThan(5);
    expect(beatsOf(bench)).toEqual(expect.arrayContaining(["cut", "impact", "named", "scored", "settled"]));
    expect(bench.cues).toContain("crowd.roar");
    expect(bench.bursts).toContain("confetti");
  });

  it("turns the page in under 2.2 seconds", async () => {
    const bench = await onTheCourt();
    const from = bench.time;
    const turned = bench.send({ type: "turn", round: round(2) });
    await bench.until(() => turned.doneAt() !== null);
    expect(bench.time - from).toBeLessThan(2.2);
    expect(beatsOf(bench)).toContain("turned");
  });

  it("is gentle when a player is passed", async () => {
    const bench = await onTheCourt();
    const passed = bench.send({ type: "reveal", answer: answer("star", 1, "passed") });
    await bench.until(() => passed.doneAt() !== null);
    expect(bench.bursts).not.toContain("confetti");
    expect(bench.cues.filter((cue) => cue.startsWith("crowd"))).toEqual([]);
  });
});

describe("things that overlap", () => {
  it("loses none of three guesses in two seconds", async () => {
    const bench = await onTheCourt();
    const landings: ReturnType<Bench["send"]>[] = [];
    for (const [id, rank, zone] of [["a", 300, "deep"], ["b", 30, "midrange"], ["c", 4, "rim"]] as const) {
      bench.send({ type: "throw", pick: pick(id) });
      await bench.run(0.12);
      landings.push(bench.send({ type: "land", guess: guess(id, rank, zone) }));
      await bench.run(0.4);
    }
    await bench.until(() => landings.every((landing) => landing.doneAt() !== null), 4);
    expect(beatsOf(bench).filter((beat) => beat === "slap")).toHaveLength(3);
    expect(bench.clock.rate).toBe(1);
  });

  it("hurries the opening when somebody is quicker than the page", async () => {
    const bench = createBench();
    const opened = bench.send({ type: "open", round: round(1) });
    await bench.run(0.2);
    bench.send({ type: "throw", pick: pick("early") });
    const landed = bench.send({ type: "land", guess: guess("early", 50, "three") });
    const took = await bench.until(() => opened.doneAt() !== null);
    expect(took).toBeLessThan(0.4);
    await bench.until(() => landed.doneAt() !== null, 3);
    expect(beatsOf(bench)).toEqual(expect.arrayContaining(["opened", "slap"]));
  });

  it("pins a hint while a guess is landing and while the page still opens", async () => {
    const bench = createBench();
    bench.send({ type: "open", round: round(1) });
    const first = bench.send({ type: "hint", from: "start", hint: { level: 1, label: "", text: "" } });
    await bench.until(() => first.doneAt() !== null, 3);
    bench.send({ type: "throw", pick: pick("a") });
    const landed = bench.send({ type: "land", guess: guess("a", 4, "rim") });
    await bench.run(0.3);
    const second = bench.send({ type: "hint", from: "clock", hint: { level: 2, label: "", text: "" } });
    await bench.until(() => landed.doneAt() !== null && second.doneAt() !== null, 4);
    expect(beatsOf(bench).filter((beat) => beat === "pinned")).toHaveLength(2);
  });

  it("lets the page open in peace when only the first clue waits for it", async () => {
    const alone = createBench();
    const opened = alone.send({ type: "open", round: round(1) });
    const usual = await alone.until(() => opened.doneAt() !== null);
    const bench = createBench();
    const beside = bench.send({ type: "open", round: round(1) });
    bench.send({ type: "hint", from: "start", hint: { level: 1, label: "", text: "" } });
    expect(await bench.until(() => beside.doneAt() !== null)).toBeCloseTo(usual, 1);
  });

  it("solves while a hint arrives and another cut-out is still in hand", async () => {
    const bench = await onTheCourt();
    bench.send({ type: "throw", pick: pick("star") });
    bench.send({ type: "throw", pick: pick("late") });
    const hint = bench.send({ type: "hint", from: "clock", hint: { level: 2, label: "", text: "" } });
    const solved = bench.send({ type: "reveal", answer: answer("star", 1) });
    await bench.until(() => solved.doneAt() !== null && hint.doneAt() !== null, 8);
    expect(bench.troubles).toEqual([]);
  });

  it("goes home in the middle of a solve without leaving anybody waiting", async () => {
    const bench = await onTheCourt();
    bench.send({ type: "throw", pick: pick("star") });
    const solved = bench.send({ type: "reveal", answer: answer("star", 1) });
    await bench.run(0.7);
    const covered = bench.send({ type: "cover", chain: [] });
    await bench.until(() => solved.doneAt() !== null && covered.doneAt() !== null, 3);
    expect(bench.clock.rate).toBe(1);
  });

  it("settles a landing whose court is gone", async () => {
    const bench = await onTheCourt();
    bench.send({ type: "throw", pick: pick("a") });
    bench.send({ type: "cover", chain: [] });
    const landed = bench.send({ type: "land", guess: guess("a", 80, "three") });
    await bench.until(() => landed.doneAt() !== null, 3);
  });
});

describe("hurrying", () => {
  it("does not let a tap wipe out the hit itself, but shortens the rest", async () => {
    const bench = await onTheCourt();
    bench.send({ type: "throw", pick: pick("star") });
    await bench.run(0.3);
    const solved = bench.send({ type: "reveal", answer: answer("star", 1) });
    await bench.run(0.2);
    bench.director.hurry();
    await bench.run(0.1);
    expect(bench.clock.rate).toBeLessThanOrEqual(1);
    await bench.run(0.5);
    bench.director.hurry();
    const took = await bench.until(() => solved.doneAt() !== null);
    expect(took).toBeLessThan(0.8);
    expect(beatsOf(bench)).toEqual(expect.arrayContaining(["impact", "named", "settled"]));
    await bench.run(0.1);
    expect(bench.clock.rate).toBe(1);
  });

  it("does nothing when nothing is running", async () => {
    const bench = await onTheCourt();
    bench.director.hurry();
    await bench.run(0.1);
    expect(bench.clock.rate).toBe(1);
  });
});

describe("calm mode", () => {
  it("never moves time, shakes nothing and still says everything", async () => {
    const bench = await onTheCourt({ calm: true });
    bench.send({ type: "throw", pick: pick("star") });
    const landed = bench.send({ type: "land", guess: guess("star", 4, "rim") });
    let slowest = 1;
    await bench.until(() => { slowest = Math.min(slowest, bench.clock.rate); return landed.doneAt() !== null; });
    expect(slowest).toBe(1);
    const solved = bench.send({ type: "reveal", answer: answer("star", 1) });
    await bench.until(() => { slowest = Math.min(slowest, bench.clock.rate); return solved.doneAt() !== null; }, 8);
    expect(slowest).toBe(1);
    expect(beatsOf(bench)).toEqual(expect.arrayContaining(["slap", "named", "settled"]));
  });
});
