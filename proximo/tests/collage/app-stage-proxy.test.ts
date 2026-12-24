import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStageProxy } from "@/collage/app/stageProxy";
import type { Beats, Stage, StageEvent } from "@/collage/contract";
import { scriptedStage } from "./bench/players";

const cover: StageEvent = { type: "cover", chain: [] };
const focus: StageEvent = { type: "focus", guessId: null };
const settledWithin = async (beats: Beats, ms: number): Promise<{ shown: boolean; done: boolean }> => {
  const state = { shown: false, done: false };
  void beats.shown.then(() => { state.shown = true; });
  void beats.done.then(() => { state.done = true; });
  await vi.advanceTimersByTimeAsync(ms);
  return state;
};

describe("the stand-in for the 3D stage", () => {
  const reported = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args), clearTimeout: (id: number) => clearTimeout(id), reportError: reported });
    reported.mockClear();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("keeps what is sent before the stage has loaded and plays it in order", async () => {
    const real = scriptedStage();
    const resize = vi.spyOn(real, "resize");
    let loaded: (stage: Stage) => void = () => undefined;
    const proxy = createStageProxy(() => new Promise((resolve) => { loaded = resolve; }));
    const early = proxy.send(cover);
    proxy.send(focus);
    proxy.resize({ width: 390, height: 844, top: 1, right: 2, bottom: 3, left: 4, keyboard: false });
    proxy.mood({ heat: 0.5 });
    proxy.mood({ typing: 3 });
    expect(real.sent).toHaveLength(0);
    loaded(real);
    await vi.advanceTimersByTimeAsync(0);
    expect(real.types()).toEqual(["cover", "focus"]);
    expect(resize).toHaveBeenCalledWith(expect.objectContaining({ width: 390, bottom: 3 }));
    expect(real.moods[0]).toEqual({ heat: 0.5, typing: 3 });
    const before = await settledWithin(early, 10);
    expect(before).toEqual({ shown: false, done: false });
    real.last("cover").shown();
    expect((await settledWithin(early, 10)).shown).toBe(true);
  });

  it("never leaves the game waiting for a stage that forgets to answer", async () => {
    const proxy = createStageProxy(() => Promise.resolve(scriptedStage()));
    await vi.advanceTimersByTimeAsync(0);
    const beats = proxy.send(cover);
    expect(await settledWithin(beats, 4_900)).toEqual({ shown: false, done: false });
    expect(await settledWithin(beats, 200)).toEqual({ shown: true, done: false });
    expect(await settledWithin(beats, 7_000)).toEqual({ shown: true, done: true });
  });

  it("never leaves the game waiting for a stage that does not finish loading", async () => {
    const proxy = createStageProxy(() => new Promise(() => undefined));
    expect(await settledWithin(proxy.send(cover), 5_100)).toEqual({ shown: true, done: false });
    expect(await settledWithin(proxy.send(cover), 12_100)).toEqual({ shown: true, done: true });
  });

  it("goes on without a picture when the stage cannot load, and tells the browser why", async () => {
    let fails: (why: Error) => void = () => undefined;
    const proxy = createStageProxy(() => new Promise((_, reject) => { fails = reject; }));
    const early = proxy.send(cover);
    fails(new Error("no graphics here"));
    expect(await settledWithin(early, 0)).toEqual({ shown: true, done: true });
    expect(await settledWithin(proxy.send(focus), 0)).toEqual({ shown: true, done: true });
    expect(reported).toHaveBeenCalledTimes(1);
    expect(() => { proxy.skip(); proxy.setCalm(true); proxy.dispose(); }).not.toThrow();
    expect(proxy.probe().drawCalls).toBe(0);
  });

  it("goes on when the stage breaks in the middle of an event", async () => {
    const real = scriptedStage();
    real.send = () => { throw new Error("broken event"); };
    const proxy = createStageProxy(() => Promise.resolve(real));
    await vi.advanceTimersByTimeAsync(0);
    expect(await settledWithin(proxy.send(cover), 0)).toEqual({ shown: true, done: true });
    expect(reported).toHaveBeenCalledTimes(1);
  });

  it("goes on when a beat of the stage breaks", async () => {
    const real = scriptedStage();
    real.send = () => ({ shown: Promise.reject(new Error("broken beat")), done: Promise.reject(new Error("broken beat")) });
    const proxy = createStageProxy(() => Promise.resolve(real));
    await vi.advanceTimersByTimeAsync(0);
    expect(await settledWithin(proxy.send(cover), 0)).toEqual({ shown: true, done: true });
  });

  it("throws a stage away that arrives after the page has been left", async () => {
    const real = scriptedStage();
    const dispose = vi.spyOn(real, "dispose");
    let loaded: (stage: Stage) => void = () => undefined;
    const proxy = createStageProxy(() => new Promise((resolve) => { loaded = resolve; }));
    proxy.dispose();
    loaded(real);
    await vi.advanceTimersByTimeAsync(0);
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(real.sent).toHaveLength(0);
  });
});
