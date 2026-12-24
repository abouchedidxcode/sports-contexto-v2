import type { Beats, CreateStage } from "./contract";

const now = (): Beats => ({ shown: Promise.resolve(), done: Promise.resolve() });

/** Placeholder until the engine stream lands: every event is over at once, so the game is playable without a picture. */
export const createStage: CreateStage = () => ({
  ready: Promise.resolve(),
  send: now,
  skip: () => undefined,
  resize: () => undefined,
  mood: () => undefined,
  setCalm: () => undefined,
  probe: () => ({ drawCalls: 0, triangles: 0, textures: 0, fps: 0, worstFrameMs: 0, quality: "low", figures: 0, busy: false }),
  dispose: () => undefined,
});
