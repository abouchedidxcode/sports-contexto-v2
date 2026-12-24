import type { StageEvent } from "../contract";
import type { OpenStage } from "./assemble";
import { LADDER } from "./quality";
import { troubles } from "./report";

/** Handles for captures and tests. They exist only while developing, or in a build made for testing. */
export interface StageHands {
  /** Moves the stage on by hand. Only useful with `?clock=manual`. */
  advance(ms: number): Promise<void>;
  send(event: StageEvent): void;
  hurry(): void;
  /** 1 is normal. Overrides nothing: slow motion inside a sequence still applies on top. */
  facts(): Record<string, unknown>;
  gaps(): number[];
  readonly stage: OpenStage;
}

declare global { interface Window { __stage?: StageHands } }

const allowed = (): boolean => process.env.NODE_ENV !== "production" || process.env["NEXT_PUBLIC_COLLAGE_QA"] === "1";
export const wantsManualClock = (): boolean => allowed() && new URLSearchParams(window.location.search).get("clock") === "manual";

export function handOver(stage: OpenStage): void {
  if (!allowed()) return;
  window.__stage = {
    stage,
    advance: (ms) => stage.loop.advance(ms),
    send: (event) => { stage.send(event); },
    hurry: () => stage.skip(),
    gaps: () => stage.gaps(),
    facts: () => ({
      ...stage.probe(), now: stage.clock.now, rate: stage.clock.rate, pose: stage.clock.pose, resting: stage.loop.resting, motions: stage.motions.count,
      programs: stage.screen.counts.programs, level: stage.governor.index, levels: LADDER.length, ratio: stage.screen.renderer.getPixelRatio(),
      shot: { ...stage.rig.shot, target: [...stage.rig.shot.target] }, frame: { ...stage.rig.frame }, loading: stage.assets.busy, troubles: troubles(),
    }),
  };
}
