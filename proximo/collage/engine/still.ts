import type { Beats, Motion } from "../contract";

/** A motion that is already over. */
export const still = (): Motion => ({ done: Promise.resolve(), finish: () => undefined, cancel: () => undefined });
export const atOnce = (): Beats => ({ shown: Promise.resolve(), done: Promise.resolve() });
