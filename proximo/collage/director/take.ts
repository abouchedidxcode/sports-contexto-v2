import type { Beats } from "../contract";

/** The beats of one event, held by whoever directs it. Both promises can be settled in any order and any number of times. */
export interface Take extends Beats {
  readonly name: string;
  readonly seen: boolean;
  readonly over: boolean;
  /** The words may appear. */
  show(): void;
  /** The space is free. Also shows, so nothing can end without its words. */
  end(): void;
}

export function createTake(name: string): Take {
  let [seen, over] = [false, false];
  let [settleShown, settleDone] = [(): void => undefined, (): void => undefined];
  const shown = new Promise<void>((resolve) => { settleShown = resolve; });
  const done = new Promise<void>((resolve) => { settleDone = resolve; });
  const take: Take = {
    name, shown, done,
    get seen() { return seen; },
    get over() { return over; },
    show() { if (!seen) { seen = true; settleShown(); } },
    end() { take.show(); if (!over) { over = true; settleDone(); } },
  };
  return take;
}

/** Beats for events that have nothing to wait for. */
export const atOnce = (): Beats => ({ shown: Promise.resolve(), done: Promise.resolve() });
