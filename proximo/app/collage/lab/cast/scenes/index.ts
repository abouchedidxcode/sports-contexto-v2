import type { LabStage } from "@/collage/engine/lab";
import { faces } from "./faces";
import { game } from "./game";
import { poses } from "./poses";
import { row } from "./row";

/** Buttons a scene offers. */
export type Actions = Record<string, () => void>;
export type LabScene = (stage: LabStage, query: URLSearchParams) => Promise<Actions>;

export const SCENES: Record<string, LabScene> = { poses, faces, row, game };
