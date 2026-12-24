import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HintSource } from "@/collage/app/useShow";
import { useShow } from "@/collage/app/useShow";
import type { GauntletState } from "@/lib/client/gauntletState";
import { fakePage, hooked, type Hooked } from "./bench/hooks";
import { guessOf, hintOf, lookup, roundOf, scriptedStage, stateOf } from "./bench/players";

type Show = ReturnType<typeof useShow>;
interface World { runKey: string | null; state: GauntletState; coverState: GauntletState; error: string | null }

async function open(world: World): Promise<{ stage: ReturnType<typeof scriptedStage>; show: Hooked<Show>; world: World; change: (next: Partial<World>) => Promise<void> }> {
  const stage = scriptedStage();
  const hintSource = { current: "clock" as HintSource };
  const show = await hooked(() => useShow({ stage, ...world, lookup, hintSource }));
  return { stage, show, world, change: async (next) => { Object.assign(world, next); await show.again(); } };
}
const playing = (guesses = 0, hints = 1): GauntletState => stateOf(roundOf({ guesses, hints }));
const pickOfGuess = (nth: number) => ({ id: `guess-number-${nth}`, name: `Guess Number ${nth}`, team: "BOS", group: "G" }) as const;

describe("the show: the state is right at once, the player sees it when the stage has shown it", () => {
  beforeEach(() => { fakePage(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("shows a pick at once and its rank only when the cut-out has landed", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(), coverState: stateOf(), error: null });
    expect(stage.types()).toEqual(["open"]);
    await show.doing(() => show.now.throwPick(pickOfGuess(1)));
    expect(show.now.pending.map(({ id }) => id)).toEqual(["guess-number-1"]);
    expect(stage.last("throw").event).toEqual({ type: "throw", pick: pickOfGuess(1) });
    await change({ state: playing(1) });
    expect(stage.last("land").event).toEqual(expect.objectContaining({ guess: expect.objectContaining({ id: "guess-number-1", rank: 400 }) }));
    expect(show.now.shown.guesses).toBe(0);
    expect(show.now.pending).toHaveLength(1);
    await show.doing(() => stage.last("land").shown());
    expect(show.now.shown.guesses).toBe(1);
    expect(show.now.pending).toHaveLength(0);
  });

  it("loses none of three names picked in a hurry, in whatever order they land", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(), coverState: stateOf(), error: null });
    await show.doing(() => { for (const nth of [1, 2, 3]) show.now.throwPick(pickOfGuess(nth)); });
    expect(show.now.pending.map(({ id }) => id)).toEqual(["guess-number-1", "guess-number-2", "guess-number-3"]);
    await change({ state: playing(1) });
    await change({ state: playing(2) });
    await change({ state: playing(3) });
    const lands = stage.sent.filter(({ event }) => event.type === "land");
    expect(lands).toHaveLength(3);
    await show.doing(() => lands[2]?.shown());
    expect(show.now.shown.guesses).toBe(3);
    await show.doing(() => { lands[0]?.shown(); lands[1]?.shown(); });
    expect(show.now.shown.guesses).toBe(3);
    expect(show.now.pending).toHaveLength(0);
  });

  it("puts everybody back who is still in the air when a request does not go through", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(), coverState: stateOf(), error: null });
    await show.doing(() => { show.now.throwPick(pickOfGuess(1)); show.now.throwPick(pickOfGuess(2)); });
    await change({ error: "Could not reach the game server." });
    expect(stage.sent.filter(({ event }) => event.type === "return").map(({ event }) => (event as { pick: { id: string } }).pick.id)).toEqual(["guess-number-1", "guess-number-2"]);
    expect(show.now.pending).toHaveLength(0);
  });

  it("holds a hint back until it is pinned up, and says who asked for it", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(0, 1), coverState: stateOf(), error: null });
    await change({ state: playing(0, 2) });
    expect(stage.last("hint").event).toEqual({ type: "hint", hint: hintOf(2), from: "clock" });
    expect(show.now.shown.hints).toBe(1);
    await show.doing(() => stage.last("hint").shown());
    expect(show.now.shown.hints).toBe(2);
  });

  it("uncovers the name when the stage does and the card when the celebration is over", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(2), coverState: stateOf(), error: null });
    await change({ state: stateOf(roundOf({ guesses: 2, status: "solved" })) });
    expect(stage.types()).toEqual(["open", "reveal"]);
    expect([show.now.shown.named, show.now.shown.settled]).toEqual([false, false]);
    await show.doing(() => stage.last("reveal").shown());
    expect([show.now.shown.named, show.now.shown.settled]).toEqual([true, false]);
    await show.doing(() => stage.last("reveal").done());
    expect([show.now.shown.named, show.now.shown.settled]).toEqual([true, true]);
  });

  it("lands nobody for the guess that solves it: that one belongs to the reveal", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(1), coverState: stateOf(), error: null });
    await show.doing(() => show.now.throwPick({ id: "secret-player-1", name: "Secret Player 1", team: "LAL", group: "C" }));
    await change({ state: stateOf(roundOf({ guesses: 1, status: "solved" })) });
    expect(stage.types()).toEqual(["open", "throw", "reveal"]);
    expect(show.now.pending).toHaveLength(0);
  });

  it("puts a saved game back as it was, all at once and without playing anything again", async () => {
    const { stage, show } = await open({ runKey: "a", state: playing(3, 2), coverState: stateOf(), error: null });
    expect(stage.types()).toEqual(["open"]);
    expect(stage.last("open").event).toEqual(expect.objectContaining({ round: expect.objectContaining({ guesses: [expect.objectContaining({ order: 1 }), expect.objectContaining({ order: 2 }), expect.objectContaining({ order: 3 })] }) }));
    expect(show.now.shown).toEqual({ guesses: 3, hints: 2, named: false, settled: false });
  });

  it("puts a saved game back that was left after a solve, with the card open", async () => {
    const { stage, show } = await open({ runKey: "a", state: stateOf(roundOf({ guesses: 1, status: "solved" })), coverState: stateOf(), error: null });
    expect(stage.types()).toEqual(["open"]);
    expect(show.now.shown).toEqual(expect.objectContaining({ named: true, settled: true }));
  });

  it("turns the page to the next round and forgets everything shown before", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: stateOf(roundOf({ guesses: 2, hints: 3, status: "solved" })), coverState: stateOf(), error: null });
    await change({ state: stateOf(roundOf({ guesses: 2, hints: 3, status: "solved" }), roundOf({ hints: 1, round: 2 })) });
    expect(stage.types()).toEqual(["open", "turn"]);
    expect(show.now.shown).toEqual({ guesses: 0, hints: 1, named: false, settled: false });
    expect(show.now.entering).toBe(true);
    await show.doing(() => stage.last("turn").done());
    expect(show.now.entering).toBe(false);
  });

  it("is not fooled by a beat of the last round that comes late", async () => {
    const first = roundOf({ guesses: 1 });
    const { stage, show, change } = await open({ runKey: "a", state: stateOf(first), coverState: stateOf(), error: null });
    await change({ state: stateOf({ ...first, guesses: [...first.guesses, guessOf(2, 90)], hints: [hintOf(1), hintOf(2)] }) });
    const [land, hint] = [stage.last("land"), stage.last("hint")];
    await change({ state: stateOf(roundOf({ guesses: 2, status: "passed" })) });
    const reveal = stage.last("reveal");
    await change({ state: stateOf(roundOf({ guesses: 2, status: "passed" }), roundOf({ hints: 1, round: 2 })) });
    await show.doing(() => { land.shown(); hint.shown(); reveal.shown(); reveal.done(); });
    expect(show.now.shown).toEqual({ guesses: 0, hints: 1, named: false, settled: false });
  });

  it("starts a new chain as a new game, even in the same round", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(3), coverState: stateOf(), error: null });
    await change({ runKey: null });
    await change({ runKey: "b", state: playing(0) });
    expect(stage.types()).toEqual(["open", "cover", "open"]);
    expect(show.now.shown.guesses).toBe(0);
  });

  it("never lets the interface see a name, a rank or a hint in any single render before its moment", async () => {
    const { stage, show, change } = await open({ runKey: "a", state: playing(1), coverState: stateOf(), error: null });
    await change({ state: stateOf(roundOf({ guesses: 1, hints: 2, status: "solved" })) });
    expect(show.seen.every(({ shown }) => !shown.named && !shown.settled && shown.hints <= 1)).toBe(true);
    await show.doing(() => stage.last("reveal").shown());
    expect(show.now.shown.named).toBe(true);
  });
});
