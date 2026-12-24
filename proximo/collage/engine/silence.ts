import type { Sound } from "../contract";

/** A sound desk that makes no sound, for labs and tests. */
export const silence = (): Sound => ({
  unlock: () => Promise.resolve(), play: () => undefined, music: () => undefined, tension: () => undefined, setMuted: () => undefined,
  isMuted: () => true, tap: () => null, dispose: () => undefined,
});
