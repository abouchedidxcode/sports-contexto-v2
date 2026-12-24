"use client";
import { useEffect, useRef } from "react";
import { createLabStage, type LabParts, type LabStage } from "./lab";
import type { StageOptions } from "../contract";

interface Props {
  parts: LabParts;
  options?: Partial<Omit<StageOptions, "canvas">>;
  /** Runs once the stage is up. Return a function to clean up. */
  onStage?: (stage: LabStage) => void | (() => void);
}

/** A full-window canvas with a real stage on it. Pass only the parts you want to see. `parts` and `onStage` are read once, on arrival. */
export function LabCanvas({ parts, options, onStage }: Props): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef({ parts, options, onStage });
  useEffect(() => {
    if (!canvas.current) return undefined;
    const stage = createLabStage(canvas.current, first.current.parts, first.current.options);
    const tidy = first.current.onStage?.(stage);
    return () => { tidy?.(); stage.dispose(); };
  }, []);
  return <canvas ref={canvas} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", display: "block" }} />;
}
