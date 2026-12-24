import { createCast } from "./cast";
import type { CreateStage } from "./contract";
import { createChoreographer } from "./director";
import { assemble } from "./engine/assemble";
import { handOver, wantsManualClock } from "./engine/hands";
import { createPaperKit } from "./paper";
import { createWorld } from "./world";

export { createLabStage, type LabParts, type LabStage } from "./engine/lab";

/** The real stage: everybody on it, driven by the game. */
export const createStage: CreateStage = (options, sound) => {
  const stage = assemble(options, sound, { paper: createPaperKit, world: createWorld, cast: createCast, choreographer: createChoreographer }, wantsManualClock());
  handOver(stage);
  return stage;
};
