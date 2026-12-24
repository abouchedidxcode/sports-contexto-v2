import type { BrowserContext, Page } from "@playwright/test";
import type { StageBeat } from "../../contract";

/**
 * Watches the page from inside with almost no cost: every animation frame, every input event, every change of what the game shows, long frames
 * and what caused them. Times are `performance.now()`; `origin` turns them into the clock of this process.
 */
export interface Input { type: string; at: number; handled: number; target: string; key?: string }
export interface Change { at: number; screen: string; round: number; entering: boolean; pending: number; guesses: number; rows: number; hints: number; busy: boolean; typed: string; named: string }
export interface Slow { at: number; took: number; blocked: number; blame: string[] }
export interface Answered { type: string; at: number; took: number; started: number; ended: number; target: string }
export interface Sighting {
  origin: number;
  now: number;
  frames: number[];
  inputs: Input[];
  changes: Change[];
  /** The first change to the page's own text and controls after an input. */
  touched: number[];
  slow: Slow[];
  answered: Answered[];
  beats: StageBeat[];
  paints: { name: string; at: number }[];
}

interface Witness extends Sighting { drain: () => Sighting }
declare global { interface Window { __witness?: Witness } }

function watch(): void {
  if (window.__witness || window.top !== window) return;
  const seen: Sighting = { origin: performance.timeOrigin, now: 0, frames: [], inputs: [], changes: [], touched: [], slow: [], answered: [], beats: [], paints: [] };
  const label = (node: EventTarget | null): string => (node instanceof Element ? node.closest("[data-testid]")?.getAttribute("data-testid") ?? node.tagName.toLowerCase() : "");
  const count = (id: string): number => document.querySelectorAll(`[data-testid="${id}"]`).length;
  let waiting = false;
  for (const type of ["pointerdown", "pointerup", "click", "keydown", "input", "touchstart"]) {
    window.addEventListener(type, (event) => {
      waiting = true;
      seen.inputs.push({ type, at: event.timeStamp, handled: performance.now(), target: label(event.target), ...(event instanceof KeyboardEvent ? { key: event.key } : {}) });
    }, { capture: true, passive: true });
  }
  const observe = (type: string, each: (entry: PerformanceEntry) => void, more: Record<string, unknown> = {}): void => {
    try { new PerformanceObserver((list) => list.getEntries().forEach(each)).observe({ type, buffered: true, ...more }); } catch { /* this browser cannot say */ }
  };
  observe("paint", (entry) => seen.paints.push({ name: entry.name, at: entry.startTime }));
  observe("largest-contentful-paint", (entry) => seen.paints.push({ name: "largest-contentful-paint", at: entry.startTime }));
  observe("event", (entry) => {
    const event = entry as PerformanceEventTiming;
    if (["pointerdown", "pointerup", "click", "keydown", "input", "keyup"].includes(event.name)) seen.answered.push({ type: event.name, at: event.startTime, took: event.duration, started: event.processingStart, ended: event.processingEnd, target: label(event.target) });
  }, { durationThreshold: 16 });
  observe("long-animation-frame", (entry) => {
    const frame = entry as PerformanceEntry & { blockingDuration: number; scripts: { duration: number; invoker: string; sourceFunctionName: string; sourceURL: string; forcedStyleAndLayoutDuration: number }[] };
    const blame = [...frame.scripts].sort((one, two) => two.duration - one.duration).slice(0, 3)
      .map((script) => `${Math.round(script.duration)} ms ${script.invoker} ${script.sourceFunctionName} ${script.sourceURL.split("/").pop() ?? ""}${script.forcedStyleAndLayoutDuration > 2 ? ` (layout ${Math.round(script.forcedStyleAndLayoutDuration)} ms)` : ""}`.trim());
    seen.slow.push({ at: frame.startTime, took: frame.duration, blocked: frame.blockingDuration, blame });
  });
  const start = (): void => {
    new MutationObserver(() => { if (waiting) { waiting = false; seen.touched.push(performance.now()); } })
      .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
  };
  if (document.documentElement) start(); else document.addEventListener("readystatechange", start, { once: true });
  let last = "";
  let beats = 0;
  let stage: ReturnType<NonNullable<Window["__collage"]>["stage"]> | null = null;
  const look = (time: number): void => {
    seen.frames.push(time);
    const game = window.__collage;
    if (game) {
      /* The stage works out its answer, so it is asked ten times a second only. Its beats carry their own exact time. */
      if (!stage || seen.frames.length % 6 === 0) stage = game.stage();
      const input = document.querySelector<HTMLInputElement>('[data-testid="cg-input"]');
      const now: Omit<Change, "at"> = {
        screen: game.screen(), round: game.round(), entering: game.entering(), pending: game.pending(), guesses: game.guesses().length, rows: count("cg-guess-row"), hints: count("cg-hint-card"),
        busy: stage.busy, typed: input?.value ?? "", named: document.querySelector('[data-testid="cg-found-name"]')?.textContent ?? "",
      };
      const key = JSON.stringify(now);
      if (key !== last) { last = key; seen.changes.push({ at: performance.now(), ...now }); }
      const all = stage.beats;
      const newest = all?.[all.length - 1]?.at ?? 0;
      if (all && newest > beats) { for (const beat of all) if (beat.at > beats) seen.beats.push({ beat: beat.beat, at: beat.at }); beats = newest; }
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  const drain = (): Sighting => {
    const taken = { ...seen, now: performance.now() };
    Object.assign(seen, { frames: [], inputs: [], changes: [], touched: [], slow: [], answered: [], beats: [], paints: [] });
    return taken;
  };
  Object.defineProperty(window, "__witness", { value: Object.assign(seen, { drain }), configurable: true });
}

export const installWitness = (context: BrowserContext): Promise<unknown> => context.addInitScript(watch);

const EMPTY: Omit<Sighting, "origin" | "now"> = { frames: [], inputs: [], changes: [], touched: [], slow: [], answered: [], beats: [], paints: [] };

/** Everything seen since the last call. Call it before a reload, or what was seen is gone with the page. */
export async function testimony(page: Page): Promise<Sighting> {
  return (await page.evaluate(() => window.__witness?.drain() ?? null).catch(() => null)) ?? { origin: 0, now: 0, ...EMPTY };
}

/** Joins sightings from before and after a reload. All times become milliseconds since the epoch. */
export function joined(parts: readonly Sighting[]): Sighting {
  const whole: Sighting = { origin: 0, now: 0, frames: [], inputs: [], changes: [], touched: [], slow: [], answered: [], beats: [], paints: [] };
  for (const part of parts) {
    const shift = <Item extends { at: number }>(list: readonly Item[]): Item[] => list.map((item) => ({ ...item, at: item.at + part.origin }));
    whole.now = part.now + part.origin;
    whole.frames.push(...part.frames.map((at) => at + part.origin));
    whole.touched.push(...part.touched.map((at) => at + part.origin));
    whole.inputs.push(...shift(part.inputs).map((input) => ({ ...input, handled: input.handled + part.origin })));
    whole.answered.push(...shift(part.answered).map((item) => ({ ...item, started: item.started + part.origin, ended: item.ended + part.origin })));
    whole.changes.push(...shift(part.changes));
    whole.slow.push(...shift(part.slow));
    whole.beats.push(...shift(part.beats));
    whole.paints.push(...shift(part.paints));
  }
  return whole;
}
