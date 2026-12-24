import type { Page } from "@playwright/test";
import type { TestId } from "../../contract";
import { answersOf, atRank, byName, dealSeeded, inZone, todayOf, warmUp, type Dealt, type Pickable } from "./chain";
import type { Session } from "./browser";
import type { Line, Step, Until, Who } from "./script";
import { sleepTab } from "./tab";
import { blackout, Weather } from "./weather";
import { appears, at, press, pressAt, type, visible } from "./ui";
import { testimony, type Sighting } from "./witness";

export interface Mark { name: string; at: number }
export interface Guessed { round: number; order: number; id: string; name: string; rank: number; zone: string; /** Just before the pick, milliseconds since the epoch. */ at: number }

export interface PlayerOptions {
  seed: string;
  /** Milliseconds between two letters. */
  pace?: number;
  /** Takes a picture with this name, now. */
  still?: (name: string) => Promise<void>;
  /** Around every page load, so that a recorder can save its sound and start again. */
  leaving?: () => Promise<void>;
  arrived?: () => Promise<void>;
}

/** Plays through the real cover with real touches, clicks and keys. It knows the answers; the page never learns that. */
export class Player {
  readonly marks: Mark[] = [];
  readonly sightings: Sighting[] = [];
  readonly guessed: Guessed[] = [];
  readonly dealt: Dealt[] = [];
  /** Steps the page has no button for. Every run says so. */
  readonly skipped: string[] = [];
  chain: Dealt | null = null;
  private daily: Dealt | null = null;
  private readonly page: Page;
  private readonly touch: boolean;
  readonly weather: Weather;
  private seeds = 0;

  constructor(readonly session: Session, private readonly options: PlayerOptions) {
    this.page = session.page;
    this.touch = session.device.touch;
    this.weather = new Weather(session.page);
  }

  /** Learns the answers before the page opens. Every random chain the page then asks for comes from the seed. */
  async deal(lines: readonly Line[] = []): Promise<void> {
    const { base } = this.session;
    const first = await dealSeeded(base, this.options.seed);
    warmUp(first.answers);
    if (lines.some(({ step }) => step.do === "slides" || (step.do === "play" && step.mode === "daily"))) {
      const info = await todayOf(base);
      this.daily = { info, answers: await answersOf(base, info.ref), seed: null };
      warmUp(this.daily.answers.slice(0, 1));
    }
    const next = async (): Promise<string> => {
      this.chain = this.seeds === 0 ? first : await dealSeeded(base, `${this.options.seed}+${this.seeds}`);
      this.seeds += 1;
      this.dealt.push(this.chain);
      return JSON.stringify(this.chain.info);
    };
    const trouble = (problem: unknown): void => this.session.note("request", `could not deal the chain: ${String(problem)}`);
    if (this.session.isSafari) {
      await this.page.route("**/api/gauntlet/practice", async (route) => { try { await route.fulfill({ status: 200, contentType: "application/json", body: await next() }); } catch (problem) { trouble(problem); await route.continue(); } });
      return;
    }
    /* The real request still goes to the real server, so its time is real. Playwright's own `route` would switch the browser's cache off and make every load look like a first one. */
    const { cdp } = this.session;
    cdp.on("Fetch.requestPaused", ({ requestId }) => {
      void next().then((body) => cdp.send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from(body).toString("base64") }))
        .catch((problem: unknown) => { trouble(problem); void cdp.send("Fetch.continueRequest", { requestId }).catch(() => undefined); });
    });
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/gauntlet/practice", requestStage: "Response" }] });
  }

  mark(name: string): void { this.marks.push({ name, at: Date.now() }); }

  async play(lines: readonly Line[]): Promise<void> {
    for (const line of lines) {
      this.mark(`> ${line.text}`);
      try { await this.step(line.step); } catch (problem) { throw new Error(`"${line.text}": ${problem instanceof Error ? problem.message.split("\n")[0] : String(problem)}`); }
    }
    await this.collect();
  }

  async collect(): Promise<void> { this.sightings.push(await testimony(this.page)); }

  private readonly tap = (id: TestId | string, text?: string, timeout?: number): Promise<number> => press(this.page, id, this.touch, { ...(text ? { text } : {}), ...(timeout ? { timeout } : {}) });
  private game<T>(read: (probe: NonNullable<Window["__collage"]>) => T): Promise<T | null> { return this.page.evaluate(`(${read.toString()})(window.__collage ?? { screen: () => "none", round: () => 0, guesses: () => [], clock: () => ({ remainingMs: 0 }), entering: () => false, pending: () => 0, stage: () => ({ busy: false }), sound: () => null })`) as Promise<T | null>; }

  /** Asks from outside, because the strict security header of the production build forbids a waiting expression inside the page. */
  private async until(what: string, ready: string, timeout = 20_000): Promise<void> {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const answer = await this.page.evaluate(ready).catch((problem: unknown) => { if (/context was destroyed|navigation/i.test(String(problem))) return false; throw problem; });
      if (answer) return;
      await this.page.waitForTimeout(30);
    }
    throw new Error(`waited ${timeout / 1000} s for ${what}`);
  }

  private async round(): Promise<number> { return (await this.game((probe) => probe.round())) ?? 1; }
  private async answer(): Promise<{ id: string; name: string }> {
    const answer = this.chain?.answers[(await this.round()) - 1];
    if (!answer) throw new Error("no chain has been dealt yet");
    return answer;
  }

  private async choose(who: Who): Promise<Pickable> {
    const round = await this.round();
    const { id, name } = await this.answer();
    if ("answer" in who) return { ...byName(id, name), rank: 1, zone: "target" };
    const taken = new Set([id, ...this.guessed.filter((guess) => guess.round === round).map((guess) => guess.id), ...(this.chain?.answers.slice(0, round - 1).map((answer) => answer.id) ?? [])]);
    if ("name" in who) return byName(id, who.name);
    return "rank" in who ? atRank(id, who.rank, taken) : inZone(id, who.zone, taken);
  }

  private async focusInput(): Promise<void> {
    const ready = await this.page.evaluate((selector) => document.activeElement?.matches(selector) ?? false, at("cg-input"));
    if (!ready) await this.tap("cg-input");
  }

  /** Letters somebody left in the box go first, with the key a player would use. */
  private async empty(): Promise<void> {
    for (let left = (await this.page.inputValue(at("cg-input"))).length; left > 0; left = (await this.page.inputValue(at("cg-input"))).length) for (let nth = 0; nth < left; nth++) await this.page.keyboard.press("Backspace");
  }

  private async pick(player: Pickable, pace = this.options.pace ?? 85): Promise<number> {
    await this.focusInput();
    await this.empty();
    await type(this.page, player.typed, pace);
    const round = await this.round();
    const order = this.guessed.filter((guess) => guess.round === round).length + 1;
    this.guessed.push({ round, order, id: player.id, name: player.name, rank: player.rank, zone: player.zone, at: Date.now() });
    if (this.touch) await this.tap("cg-suggestion", player.name, 8000);
    else {
      await this.until(`${player.name} among the suggestions`, `(document.querySelector('${at("cg-suggestion")}')?.textContent ?? "").replace(/\\s+/g, "").includes(${JSON.stringify(player.name.replace(/\s+/g, ""))})`, 8000);
      await this.page.keyboard.press("Enter");
    }
    this.mark(`r${round}.pick${order}`);
    return order;
  }

  private landed(name: string): Promise<void> {
    return this.until(`${name} to land`, `(window.__collage?.guesses() ?? []).some((guess) => guess.name === ${JSON.stringify(name)})`);
  }

  private async throughMenu(id: TestId): Promise<void> {
    if (!(await visible(this.page, id)) && (await visible(this.page, "cg-menu"))) await this.tap("cg-menu");
    await this.tap(id);
  }

  /** An interface without a way home yet: opening the page again is what a player would do. */
  private async home(): Promise<void> {
    if ((await visible(this.page, "cg-home")) || (await visible(this.page, "cg-menu"))) await this.throughMenu("cg-home");
    else { this.skipped.push("no button leads home yet, the page was opened again instead"); await this.load(true); }
    await appears(this.page, "cg-title");
  }

  private async pressWords(words: RegExp, what: string): Promise<void> {
    const name = await this.page.evaluate(({ source, flags }) => [...document.querySelectorAll<HTMLElement>("button, a, [role=menuitem]")].filter((node) => node.getClientRects().length > 0)
      .map((node) => (node.getAttribute("aria-label") ?? node.textContent ?? "").trim()).find((label) => new RegExp(source, flags).test(label)) ?? null, { source: words.source, flags: words.flags });
    if (!name) throw new Error(`no button for ${what}`);
    await pressAt(this.page, "button, a, [role=menuitem]", this.touch, { text: name });
  }

  private async wait(until: Until): Promise<void> {
    const shown = `document.querySelectorAll('${at("cg-hint-card")}').length`;
    if (until.kind === "time") await this.page.waitForTimeout(until.ms);
    else if (until.kind === "clock") await this.until(`the clock to read ${until.seconds}`, `window.__collage.clock().running && window.__collage.clock().remainingMs <= ${until.seconds * 1000}`, 40_000);
    else if (until.kind === "hint") { const now = (await this.page.evaluate(shown)) as number; await this.until("the clock to bring a hint", `${shown} > ${now} || window.__collage.clock().done`, 40_000); }
    else if (until.kind === "landed") await this.until("everything to land", "window.__collage && window.__collage.pending() === 0 && !window.__collage.entering()", 45_000);
    else await this.until("the stage to come to rest", "(() => { const game = window.__collage; if (!game || game.entering() || game.pending() > 0 || game.stage().busy) { window.__restless = performance.now(); return false; } window.__restless ??= performance.now(); return performance.now() - window.__restless > 300; })()", 15_000).catch(() => undefined);
  }

  private async cleared(): Promise<void> { await appears(this.page, "cg-next", 25_000); this.mark(`r${await this.round()}.card`); }

  private async solve(): Promise<void> {
    const { id, name } = await this.answer();
    await this.pick({ ...byName(id, name), rank: 1, zone: "target" });
    await this.until("the player card", `["reveal", "found", "final"].includes(window.__collage.screen())`);
  }

  private async pass(): Promise<void> { await this.tap("cg-pass"); await this.tap("cg-pass-yes"); await this.until("the reveal", `["reveal", "found"].includes(window.__collage.screen())`); }

  private async next(): Promise<void> {
    const round = await this.round();
    await this.tap("cg-next", undefined, 25_000);
    if (round >= 7) { await appears(this.page, "cg-final"); return; }
    await this.until("the next court", `window.__collage.screen() === "round" && window.__collage.round() === ${round + 1}`);
  }

  private async load(again: boolean): Promise<void> {
    if (again) { await this.collect(); await this.options.leaving?.(); await this.session.reload(); } else await this.session.load();
    await this.options.arrived?.();
  }

  /** Opens the page. The recorder must be running before this. */
  start(): Promise<void> { return this.load(false); }

  private async step(step: Step): Promise<void> {
    switch (step.do) {
      case "cover":
        await this.until("the cover", `document.querySelector('${at("cg-title")}, ${at("cg-howto")}') !== null`, 45_000);
        if (!step.first && (await visible(this.page, "cg-howto"))) await this.tap("cg-howto-skip");
        return;
      case "slides":
        if (step.skip) { await this.tap("cg-howto-skip"); return; }
        for (let slide = 0; slide < 6 && (await visible(this.page, "cg-howto")); slide++) { this.mark(`slide${slide + 1}`); await this.page.waitForTimeout(900); await this.tap("cg-howto-next"); await this.page.waitForTimeout(250); }
        this.knowDaily();
        return;
      case "play":
        await this.tap(step.mode === "daily" ? "cg-play-daily" : "cg-play-random");
        await appears(this.page, "cg-round");
        if (step.mode === "daily") this.knowDaily();
        return;
      case "resume": if (await visible(this.page, "cg-round")) return; await this.pressWords(/^continue( random chain)?/i, "going on with the chain"); await this.until("the game", `window.__collage.screen() !== "title"`); return;
      case "guess": { const player = await this.choose(step.who); await this.pick(player); if (!("answer" in step.who)) await this.landed(player.name); return; }
      case "fast": for (const who of step.who) await this.pick(await this.choose(who), 60); return;
      case "miss": await this.focusInput(); await type(this.page, step.text, 60); await this.page.keyboard.press("Enter"); return;
      case "typing": await this.focusInput(); await type(this.page, step.text); return;
      case "clear": await this.focusInput(); await this.empty(); return;
      case "wait": await this.wait(step.until); return;
      case "hint": { const before = await this.page.locator(at("cg-hint-card")).count(); await this.tap("cg-hint"); await this.until("the hint", `document.querySelectorAll('${at("cg-hint-card")}').length > ${before} || !document.querySelector('${at("cg-hint")}')`); return; }
      case "keep": await this.tap("cg-pass"); await this.page.waitForTimeout(900); await this.tap("cg-pass-keep"); return;
      case "pass": await this.pass(); await this.cleared(); return;
      case "solve": await this.solve(); await this.cleared(); return;
      case "next": await this.next(); return;
      case "skip": { const { width, height } = this.session.device; if (this.touch) await this.page.touchscreen.tap(width / 2, height * 0.35); else await this.page.mouse.click(width / 2, height * 0.35); return; }
      case "home": await this.home(); return;
      case "stats": case "menu": case "share": {
        const id = `cg-${step.do}` as TestId;
        if (!(await visible(this.page, id)) && !(await visible(this.page, "cg-menu"))) { this.skipped.push(`there is no ${step.do} button yet`); return; }
        await (step.do === "stats" ? this.throughMenu(id) : this.tap(id));
        return;
      }
      case "howto": if (!(await visible(this.page, "cg-title"))) await this.tap("cg-menu"); await this.pressWords(/^how to/i, "how to play"); await appears(this.page, "cg-howto"); return;
      case "review": await pressAt(this.page, `${at("cg-chain-spot")}:nth-of-type(${step.round}), ${at("cg-chain-spot")}`, this.touch); await appears(this.page, "cg-review"); return;
      case "close": await this.pressWords(/^(close|back|done|got it|×)/i, "closing this").catch(() => this.page.keyboard.press("Escape")); return;
      case "sound": { const on = (await this.page.evaluate(() => localStorage.getItem("proximo:collage:sound"))) !== "false"; if (on !== step.on) await this.throughMenu("cg-sound"); return; }
      case "replies": await this.weather.become(step.replies); return;
      case "blackout": await blackout(this.page, step.ms); return;
      case "leave": await sleepTab(this.session, step.ms); return;
      case "reload": await this.load(true); return;
      case "rotate": { const size = this.page.viewportSize(); if (size) await this.page.setViewportSize({ width: size.height, height: size.width }); return; }
      case "still": this.mark(step.name); await this.options.still?.(step.name); return;
      case "mark": this.mark(step.name); return;
      case "finish":
        while ((await this.game((probe) => probe.screen())) !== "final") {
          if ((await this.game((probe) => probe.screen())) === "round") { await (step.how === "solving" ? this.solve() : this.pass()); await this.cleared(); }
          await this.next();
        }
        return;
    }
  }

  /** Today's chain has a number instead of a seed. */
  private knowDaily(): void {
    if (!this.daily) throw new Error("today's chain was not asked for before the take");
    this.chain = this.daily;
    this.dealt.push(this.daily);
  }
}
