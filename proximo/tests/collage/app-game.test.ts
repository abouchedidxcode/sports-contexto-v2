import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import type { MusicState, Sound } from "@/collage/contract";
import { useGame, type Game } from "@/collage/app/useGame";
import { fakePage, hooked, settle, type FakePage, type Hooked } from "./bench/hooks";
import { scriptedStage } from "./bench/players";
import { answersOf, Server } from "./bench/server";

/** Somebody for every occasion. None of them has to be close, only real. */
const [ANNA, BEN, CLEO] = ["muggsy-bogues", "manute-bol", "yao-ming"] as const;

interface Quiet extends Sound { cues: string[]; states: MusicState[] }
function quiet(): Quiet {
  const cues: string[] = [];
  const states: MusicState[] = [];
  let muted = false;
  return { cues, states, unlock: () => Promise.resolve(), play: (cue) => { cues.push(cue); }, music: (state) => { states.push(state); }, tension: () => undefined, setMuted: (next) => { muted = next; }, isMuted: () => muted, tap: () => null, dispose: () => undefined };
}

describe("the game hook on top of the real server", () => {
  let page: FakePage;
  let server: Server;
  let stage: ReturnType<typeof scriptedStage>;
  let sound: Quiet;
  let game: Hooked<Game>;
  const SEEN = { "proximo:v3:seen-howto": true };

  const open = async (saved: Record<string, unknown> = SEEN): Promise<void> => {
    page = fakePage(saved);
    server = new Server();
    vi.stubGlobal("fetch", server.fetch);
    stage = scriptedStage();
    sound = quiet();
    game = await hooked(() => useGame(stage, sound, false));
    await settle(40);
  };
  const doing = async (work: () => void): Promise<void> => { await game.doing(work); await settle(20); };
  const pass = async (ms: number): Promise<void> => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await settle(20); };
  /** The stage plays everything it was sent to the end. */
  const watch = (): Promise<void> => doing(() => { for (const { shown, done } of stage.sent) { shown(); done(); } });
  const begin = async (): Promise<void> => { await doing(() => game.now.actions.playDaily()); await watch(); };
  const names = (): string[] => game.now.view.round?.guesses.map(({ guessId }) => guessId) ?? [];
  const secret = (round = 1): string => answersOf(game.now.view.info)[round - 1] as string;
  const solve = async (round = 1): Promise<void> => { await doing(() => game.now.actions.guess(secret(round))); };

  beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2027-01-04T16:00:00Z") }); });
  afterEach(async () => { await game.gone(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("opens today's chain with the free line of round 1 and the clock running", async () => {
    await open();
    expect(game.now.view.screen).toBe("title");
    await begin();
    const { view } = game.now;
    expect([view.screen, view.mode, view.meta.index, view.round?.hints.length, view.clock.running]).toEqual(["round", "daily", 1, 1, true]);
    expect(view.clock.remainingMs).toBe(24_000);
  });

  it("asks for one name at a time and keeps the others in the order they were picked", async () => {
    await open();
    await begin();
    server.hold();
    await doing(() => game.now.actions.guess(ANNA));
    await doing(() => game.now.actions.guess(BEN));
    await doing(() => game.now.actions.guess(CLEO));
    expect(server.guessed).toEqual([ANNA]);
    expect(game.now.view.pending.map(({ id }) => id)).toEqual([ANNA, BEN, CLEO]);
    expect(stage.types().filter((type) => type === "throw")).toHaveLength(3);
    await doing(() => server.letOne());
    expect(server.guessed).toEqual([ANNA, BEN]);
    await doing(() => server.letOne());
    await doing(() => server.letOne());
    expect(server.guessed).toEqual([ANNA, BEN, CLEO]);
    await watch();
    expect(names()).toEqual([ANNA, BEN, CLEO]);
    expect(game.now.view.pending).toEqual([]);
  });

  it("asks for nobody twice, whether they are still in the air or already standing", async () => {
    await open();
    await begin();
    await doing(() => game.now.actions.guess(ANNA));
    await doing(() => game.now.actions.guess(ANNA));
    await watch();
    await doing(() => game.now.actions.guess(ANNA));
    expect(server.guessed).toEqual([ANNA]);
    expect(stage.types().filter((type) => type === "throw")).toHaveLength(1);
  });

  it("shows neither rank nor name before the stage has, in any render", async () => {
    await open();
    await begin();
    const from = game.seen.length;
    await doing(() => game.now.actions.guess(ANNA));
    const landed = stage.last("land");
    const rank = (landed.event as { guess: { rank: number } }).guess.rank;
    expect(rank).toBeGreaterThan(1);
    for (const { view } of game.seen.slice(from)) expect([view.round?.guesses.length, view.latest, view.closest]).toEqual([0, null, null]);
    await doing(() => landed.shown());
    expect(game.now.view.latest).toEqual(expect.objectContaining({ guessId: ANNA, rank }));
    const before = game.seen.length;
    const id = secret();
    const { name } = await import("@/collage/app/convert").then(({ pickOf }) => pickOf(id, id, new Map((game.now.view.items ?? []).map((item) => [item.id, item]))));
    await solve();
    expect(game.now.view.screen).toBe("reveal");
    for (const { view } of game.seen.slice(before)) {
      expect([view.state.rounds[0]?.answer, view.state.rounds[0]?.status, view.score]).toEqual([null, "playing", 0]);
      /* `title` is the cover's own copy of the saved game. The cover is not up. */
      expect(JSON.stringify({ ...view, title: null, items: null, pending: view.pending.filter((pick) => pick.id !== id), guessed: [...view.guessed].filter((other) => other !== id) })).not.toContain(name);
    }
    await doing(() => stage.last("reveal").shown());
    expect(game.now.view.state.rounds[0]?.answer?.id).toBe(id);
    expect(game.now.view.screen).toBe("reveal");
    await doing(() => stage.last("reveal").done());
    expect(game.now.view.screen).toBe("found");
  });

  /* Two known bugs, see collage/docs/requests/lead-two-names-in-the-air.md. `fails` turns red when they are fixed: then make them plain `it`. */
  it.fails("drops what was still waiting when somebody solves it, and leaves nobody hanging in the air", async () => {
    await open();
    await begin();
    server.hold();
    await doing(() => game.now.actions.guess(secret()));
    await doing(() => game.now.actions.guess(BEN));
    await doing(() => server.letAll());
    expect(server.guessed).toEqual([secret()]);
    await watch();
    expect(game.now.view.screen).toBe("found");
    expect(game.now.view.pending).toEqual([]);
  });

  it.fails("gives every name back when the server cannot be reached, says so, and plays on afterwards", async () => {
    await open();
    await begin();
    server.hold();
    await doing(() => game.now.actions.guess(ANNA));
    await doing(() => game.now.actions.guess(BEN));
    server.refuse(0);
    await doing(() => server.letOne());
    expect(stage.sent.filter(({ event }) => event.type === "return").map(({ event }) => (event as { pick: { id: string } }).pick.id)).toEqual([ANNA, BEN]);
    expect(game.now.view.pending).toEqual([]);
    expect(game.now.view.error).toMatch(/could not reach the game server/i);
    expect(server.guessed).toEqual([ANNA]);
    server.letAll();
    await doing(() => game.now.actions.guess(BEN));
    await watch();
    expect(names()).toEqual([BEN]);
    expect(game.now.view.error).toBeNull();
  });

  it("brings a hint when the clock runs out, and tells it apart from one that was asked for", async () => {
    await open();
    await begin();
    await pass(23_900);
    expect(server.of("/api/hint")).toHaveLength(0);
    await pass(300);
    expect(server.of("/api/hint").map(({ body }) => body["level"])).toEqual([2]);
    expect(sound.cues).toContain("clock.horn");
    expect(stage.last("hint").event).toEqual(expect.objectContaining({ from: "clock" }));
    await watch();
    await doing(() => game.now.actions.hint());
    expect(stage.last("hint").event).toEqual(expect.objectContaining({ from: "player" }));
    await watch();
    expect(game.now.view.round?.hints).toHaveLength(3);
  });

  it("stops the clock for a question, a page over the court, a request and a page turn, and never loses its place", async () => {
    await open();
    await begin();
    await pass(4000);
    const left = game.now.view.clock.remainingMs;
    expect(left).toBeLessThan(20_300);
    for (const [on, off] of [["askPass", "keepPlaying"], ["openHelp", "closeHelp"], ["openStats", "closeStats"]] as const) {
      await doing(() => game.now.actions[on]());
      await pass(3000);
      expect([on, game.now.view.clock.running, game.now.view.clock.remainingMs]).toEqual([on, false, left]);
      await doing(() => game.now.actions[off]());
    }
    server.hold();
    await doing(() => game.now.actions.guess(ANNA));
    await pass(3000);
    expect([game.now.view.clock.running, game.now.view.clock.remainingMs]).toEqual([false, left]);
    await doing(() => server.letAll());
    await watch();
    await solve();
    await watch();
    await doing(() => game.now.actions.next());
    expect([game.now.view.entering, game.now.view.clock.running, game.now.view.clock.remainingMs]).toEqual([true, false, 24_000]);
  });

  it("tops the clock up to 14 seconds for a guess, like the current game", async () => {
    await open();
    await begin();
    await pass(20_000);
    expect(game.now.view.clock.remainingMs).toBeLessThan(4200);
    await doing(() => game.now.actions.guess(ANNA));
    expect(game.now.view.clock.remainingMs).toBeGreaterThan(13_700);
    expect(game.now.view.clock.remainingMs).toBeLessThanOrEqual(14_000);
  });

  it("comes back to a saved daily game with everybody standing and nothing played again", async () => {
    await open();
    await begin();
    await doing(() => game.now.actions.guess(ANNA));
    await doing(() => game.now.actions.guess(BEN));
    await doing(() => game.now.actions.hint());
    await watch();
    const before = game.now.view.round;
    const saved = Object.fromEntries([...page.storage].map(([key, value]) => [key, JSON.parse(value) as unknown]));
    await game.gone();
    await open(saved);
    expect(game.now.view.title.daily.rounds[0]?.guesses).toHaveLength(2);
    await doing(() => game.now.actions.playDaily());
    expect(stage.types().filter((type) => type !== "cover")).toEqual(["open"]);
    expect(game.now.view.round?.guesses).toEqual(before?.guesses);
    expect(game.now.view.round?.hints).toEqual(before?.hints);
    expect(server.guessed).toEqual([]);
  });

  it("comes back to a random game, and a new one starts from nothing", async () => {
    await open();
    await doing(() => game.now.actions.playRandom());
    await watch();
    await doing(() => game.now.actions.guess(ANNA));
    await watch();
    const first = game.now.view.info;
    const saved = Object.fromEntries([...page.storage].map(([key, value]) => [key, JSON.parse(value) as unknown]));
    await game.gone();
    await open(saved);
    expect(game.now.view.title.practice?.rounds[0]?.guesses).toHaveLength(1);
    await doing(() => game.now.actions.resumeRandom());
    expect([game.now.view.mode, names(), game.now.view.info]).toEqual(["practice", [ANNA], first]);
    await doing(() => game.now.actions.home());
    await doing(() => game.now.actions.playRandom());
    await watch();
    expect([game.now.view.mode, names()]).toEqual(["practice", []]);
    expect(game.now.view.info).not.toEqual(first);
  });

  it("plays all seven to the end, solving some and passing others, and adds the points up like the rules say", async () => {
    await open();
    await begin();
    for (let round = 1; round <= 7; round++) {
      expect(game.now.view.meta.index).toBe(round);
      if (round % 3 === 0) { await doing(() => game.now.actions.askPass()); await doing(() => game.now.actions.confirmPass()); } else await solve(round);
      await watch();
      expect(game.now.view.screen).toBe("found");
      await doing(() => game.now.actions.next());
      await watch();
    }
    expect(game.now.view.screen).toBe("final");
    expect(game.now.view.score).toBe(5 * 220);
    expect(stage.types().filter((type) => type !== "throw" && type !== "cover")).toEqual(["open", "reveal", ...Array.from({ length: 6 }, () => ["turn", "reveal"]).flat(), "finale"]);
    expect(sound.states[sound.states.length - 1]).toBe("finale");
  });
});
