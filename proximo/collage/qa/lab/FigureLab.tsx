"use client";
import { useEffect, useRef } from "react";
import type { CreateFigureFactory } from "../../contract";
import { Press } from "./press";
import { draw, type Answer, type Ask } from "./sheets";

export interface FigureHook { draw: (ask: Ask) => Promise<Answer>; missing: string | null }
declare global { interface Window { __figures?: FigureHook } }

/** `?maker=-a`, `-b`, `-c`, or nothing for the one the game uses. A folder that does not exist yet is an answer, not a crash. */
async function makerNamed(name: string): Promise<CreateFigureFactory> {
  const found = (await import(`../../figure${name}/index.ts`)) as { createFigureFactory?: CreateFigureFactory };
  if (!found.createFigureFactory) throw new Error(`collage/figure${name} has no createFigureFactory`);
  return found.createFigureFactory;
}

/** Draws sheets for the test bench on request. Shows nothing by itself. */
export function FigureLab(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return undefined;
    let press: Press | null = null;
    let gone = false;
    const name = new URLSearchParams(window.location.search).get("maker") ?? "";
    const missing = (reason: string): void => { window.__figures = { draw: () => Promise.reject(new Error(reason)), missing: reason }; };
    if (!/^(-[a-z])?$/.test(name)) missing("unknown maker");
    else void makerNamed(name).then((create) => {
      if (gone) return;
      press = new Press(surface, create);
      const { factory } = press;
      return factory.ready.then(() => { window.__figures = { draw: (ask) => draw(press as Press, ask), missing: null }; });
    }).catch((error: unknown) => missing(error instanceof Error ? error.message : String(error)));
    return () => { gone = true; delete window.__figures; press?.dispose(); };
  }, []);
  return <canvas ref={canvas} data-testid="bench-sheet" />;
}
