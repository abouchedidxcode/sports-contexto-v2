"use client";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import type { LabStage } from "@/collage/engine/lab";
import { createWorld } from "@/collage/world";
import { ripOnCourt } from "./realRip";

/** What the interface covers during a solve: next to nothing. */
const FREE = { top: 0, right: 0, bottom: 0, left: 0, keyboard: false } as const;

/** A real stage with a real place on it, for looking at paper where the game uses it. */
export default function CourtLab(): React.ReactElement {
  const begin = (stage: LabStage): void => {
    stage.resize({ width: window.innerWidth, height: window.innerHeight, ...FREE });
    void ripOnCourt(stage, new URLSearchParams(window.location.search)).then(() => { document.body.dataset.ready = "1"; });
  };
  return <LabCanvas parts={{ world: createWorld }} onStage={begin} />;
}
