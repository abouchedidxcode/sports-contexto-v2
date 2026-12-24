"use client";
import { useEffect, useRef } from "react";
import { runLab } from "./run";

/** Pick a picture with ?sheet=name. The canvas is exactly as large as the sheet, captures read it straight from window.__figureA. */
export function FigureLab(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return undefined;
    return runLab(canvas.current, new URLSearchParams(window.location.search));
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "auto", background: "#1b1917" }}>
      <canvas ref={canvas} style={{ display: "block", maxWidth: "100%" }} />
    </div>
  );
}
