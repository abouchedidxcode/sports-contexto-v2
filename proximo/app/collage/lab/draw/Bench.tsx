"use client";
import { useEffect, useRef } from "react";
import { loadPixels } from "@/collage/draw";
import type { PixelStore } from "@/collage/draw";

export type Paint = (context: CanvasRenderingContext2D, store: PixelStore, scale: number) => void;

declare global { interface Window { __drawBusy?: number } }

/** A canvas in CSS pixels, as sharp as the screen. `zoom` enlarges the drawing without making it blurred: real close-ups. */
export function Bench({ width, height, zoom = 1, paint, back }: { width: number; height: number; zoom?: number; paint: Paint; back?: string }): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  latest.current = paint;
  useEffect(() => {
    let gone = false;
    window.__drawBusy = (window.__drawBusy ?? 0) + 1;
    const done = (): void => { window.__drawBusy = (window.__drawBusy ?? 1) - 1; };
    const paper = loadPixels(["cream", "news", "black", "kraft", "poster", "maple", "core", "cardEdge"], ["black", "poster"]);
    // Only a sheet that brings these faces has them, everywhere else nothing is loaded.
    const letters = ["800 20px 'Archivo Variable'", "700 20px 'Shantell Sans Variable'"].map((face) => document.fonts.load(face));
    void Promise.all([paper, ...letters]).then(([store]) => {
      const target = canvas.current;
      const context = target?.getContext("2d");
      if (gone || !target || !context) return done();
      const sharp = Math.max(2, window.devicePixelRatio);
      target.width = Math.round(width * sharp);
      target.height = Math.round(height * sharp);
      context.setTransform(sharp * zoom, 0, 0, sharp * zoom, 0, 0);
      latest.current(context, store, sharp * zoom);
      done();
    }, done);
    return () => { gone = true; };
  }, [width, height, zoom]);
  return <canvas ref={canvas} style={{ width, height, display: "block", background: back }} />;
}
