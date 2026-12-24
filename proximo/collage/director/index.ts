import type { CreateChoreographer } from "../contract";
import { atOnce } from "../engine/still";

/** Placeholder until the motion stream lands. */
export const createChoreographer: CreateChoreographer = () => ({ play: atOnce, hurry: () => undefined, update: () => undefined, dispose: () => undefined });
