"use client";
import type { GameView, StageFrame } from "../../contract";
import { OPEN, useFrame } from "../layout/useFrame";
import type { View } from "../layout/shape";

export interface RevealProps {
  view: GameView;
  seen: View;
  onFrame: (frame: StageFrame) => void;
}

/** While the player comes out, the whole window belongs to the stage. Only the switches in the corner stay. */
export function Reveal({ view, seen, onFrame }: RevealProps): React.ReactElement {
  useFrame(onFrame, seen, OPEN);
  const status = view.round?.status ?? "playing";
  return (
    <main className="cg-reveal-stage">
      <p className="cg-sr" role="status">{status === "playing" ? "" : status === "solved" ? "Player found" : "Player passed"}</p>
    </main>
  );
}
