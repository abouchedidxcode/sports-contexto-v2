import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import type { Sound } from "@/collage/contract";
import { useGame, type Game } from "@/collage/app/useGame";
import { nextLine } from "@/collage/ui/words/clue";
import { linkPredicate } from "@/components/arcade/linkText";
import type { LinkDTO } from "@/lib/shared/types";
import { fakePage, hooked, settle, type Hooked } from "./bench/hooks";
import { scriptedStage } from "./bench/players";
import { answersOf, Server } from "./bench/server";

const SILENT: Sound = { unlock: () => Promise.resolve(), play: () => undefined, music: () => undefined, tension: () => undefined, setMuted: () => undefined, isMuted: () => true, tap: () => null, dispose: () => undefined };

/** What an independent tester found when comparing this edition with the current game. */
describe("the round behaves like the current game", () => {
  let server: Server;
  let stage: ReturnType<typeof scriptedStage>;
  let game: Hooked<Game>;

  const doing = async (work: () => void): Promise<void> => { await game.doing(work); await settle(20); };
  const pass = async (ms: number): Promise<void> => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await settle(20); };
  const watch = (): Promise<void> => doing(() => { for (const { shown, done } of stage.sent) { shown(); done(); } });
  const begin = async (): Promise<void> => { await doing(() => game.now.actions.playDaily()); await watch(); };

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2027-01-04T16:00:00Z") });
    fakePage({ "proximo:v3:seen-howto": true });
    server = new Server();
    vi.stubGlobal("fetch", server.fetch);
    stage = scriptedStage();
    game = await hooked(() => useGame(stage, SILENT, false));
    await settle(40);
  });
  afterEach(async () => { await game.gone(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("drops the pass question with the round it was asked in, and never passes the next player instead", async () => {
    await begin();
    await doing(() => game.now.actions.askPass());
    expect(game.now.view.asking).toBe(true);
    await doing(() => game.now.actions.guess(answersOf(game.now.view.info)[0] as string));
    await watch();
    expect(game.now.view.asking).toBe(false);
    await doing(() => game.now.actions.next());
    await watch();
    expect([game.now.view.meta.index, game.now.view.asking]).toEqual([2, false]);
    await doing(() => game.now.actions.confirmPass());
    expect(game.now.view.round?.status).toBe("playing");
    expect(server.of("/api/reveal")).toHaveLength(0);
  });

  it("stops the shot clock while a page of the interface covers the field, and buys no hint behind it", async () => {
    await begin();
    await pass(4_000);
    const left = game.now.view.clock.remainingMs;
    await doing(() => game.now.actions.pageOver(true));
    await pass(60_000);
    expect(game.now.view.clock.running).toBe(false);
    expect(game.now.view.clock.remainingMs).toBe(left);
    expect(game.now.view.round?.hints).toHaveLength(1);
    await doing(() => game.now.actions.pageOver(false));
    await pass(1_000);
    expect(game.now.view.clock.remainingMs).toBeLessThan(left);
  });

  it("starts the clock at 24 again for somebody who comes back from the cover", async () => {
    await begin();
    await pass(9_000);
    expect(game.now.view.clock.remainingMs).toBeLessThan(16_000);
    await doing(() => game.now.actions.home());
    await doing(() => game.now.actions.playDaily());
    expect(game.now.view.clock.remainingMs).toBe(24_000);
  });

  it("lets a random chain be asked for again after every refusal", async () => {
    vi.stubGlobal("fetch", async (address: string) => (String(address).includes("practice") ? new Response("{}", { status: 503 }) : server.fetch(address)));
    for (let i = 0; i < 2; i++) {
      await doing(() => game.now.actions.playRandom());
      expect([game.now.view.title.dealing, game.now.view.screen]).toEqual([false, "title"]);
      expect(game.now.view.title.error).toBe("Could not start a random chain. Try again in a moment.");
    }
  });

  it("says who comes next in the current game's full sentences", () => {
    const link: LinkDTO = { kind: "teammates", text: "Teammates with Kobe Bryant (including Lakers 2004–07)", withRound: 1, withName: "Kobe Bryant", withFranchise: "LAL" } as LinkDTO;
    const said = (second: boolean): string => { const { main, note } = nextLine(link, second); return [...main, ...note].map(({ text }) => text).join(""); };
    expect(said(false)).toBe(`The next player ${linkPredicate(link.text)}`);
    expect(said(false)).toBe("The next player was teammates with Kobe Bryant (Lakers 2004–07)");
    expect(said(true)).toBe("And also was teammates with Kobe Bryant (Lakers 2004–07)");
  });
});
