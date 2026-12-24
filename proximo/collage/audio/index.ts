import type { CreateSound } from "../contract";

/** Placeholder until the sound stream lands: silent, but every call is safe. */
export const createSound: CreateSound = () => {
  let muted = false;
  return {
    unlock: () => Promise.resolve(),
    play: () => undefined,
    music: () => undefined,
    tension: () => undefined,
    setMuted: (next) => { muted = next; },
    isMuted: () => muted,
    tap: () => null,
    dispose: () => undefined,
  };
};
