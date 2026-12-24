"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createSound } from "../audio";
import type { Quality, Sound, Stage, StageFrame } from "../contract";
import { Interface } from "../ui";
import { createStageProxy } from "./stageProxy";
import { withTouch } from "./touch";
import { useGame } from "./useGame";
import { exposeProbe } from "./probe";

type Touched = RefObject<((guessId: string) => void) | null>;
interface Parts { stage: Stage; sound: Sound; touched: Touched }

const queryValue = (name: string): string | null => new URLSearchParams(window.location.search).get(name);
const wantsCalm = (): boolean => queryValue("calm") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wantedQuality = (): Quality | "auto" => {
  const value = queryValue("quality");
  return value === "low" || value === "mid" || value === "high" ? value : "auto";
};

/** The magazine: one canvas for the paper world, one layer of real text and controls above it. */
export function CollageApp(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [parts, setParts] = useState<Parts | null>(null);
  const touched: Touched = useRef(null);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return undefined;
    const reduced = wantsCalm();
    setCalm(reduced);
    const sound = withTouch(createSound());
    const stage = createStageProxy(async () => (await import("../stage")).createStage({
      canvas: surface, calm: reduced, quality: wantedQuality(), onGuess: (guessId) => touched.current?.(guessId),
    }, sound));
    setParts({ stage, sound, touched });
    const wake = (): void => { void sound.unlock(); };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = (): void => { const next = wantsCalm(); setCalm(next); stage.setCalm(next); };
    motion.addEventListener("change", onMotion);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      motion.removeEventListener("change", onMotion);
      stage.dispose();
      sound.dispose();
    };
  }, []);

  return (
    <div className="cg">
      <canvas ref={canvas} className="cg-stage" aria-hidden="true" />
      {parts && <Playing {...parts} calm={calm} />}
    </div>
  );
}

function Playing({ stage, sound, touched, calm }: Parts & { calm: boolean }): React.ReactElement {
  const { view, actions } = useGame(stage, sound, calm);
  useEffect(() => { touched.current = actions.focusGuess; });
  const onFrame = useRef((frame: StageFrame): void => stage.resize(frame)).current;
  useEffect(() => exposeProbe(stage, sound, view), [stage, sound, view]);
  return <Interface view={view} actions={actions} sound={sound} onFrame={onFrame} />;
}
