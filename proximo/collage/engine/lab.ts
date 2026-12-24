import type { Sound, StageOptions } from "../contract";
import { createPaperKit } from "../paper";
import { assemble, type OpenStage, type StageParts } from "./assemble";
import { handOver, wantsManualClock } from "./hands";
import { silence } from "./silence";

export type LabStage = OpenStage;
export interface LabParts extends Partial<StageParts> {
  /** Leave out for silence. */
  sound?: Sound;
}

/**
 * A real stage with only the parts you name. Everything else is an empty stand-in, so your work runs alone under the real clock, light and
 * camera. Imports nothing from the other streams except paper, so their broken moment is never yours.
 */
export function createLabStage(canvas: HTMLCanvasElement, parts: LabParts = {}, options: Partial<Omit<StageOptions, "canvas">> = {}): LabStage {
  const { sound, ...built } = parts;
  const stage = assemble({ calm: false, quality: "auto", ...options, canvas }, sound ?? silence(), { paper: createPaperKit, ...built }, wantsManualClock());
  handOver(stage);
  return stage;
}
