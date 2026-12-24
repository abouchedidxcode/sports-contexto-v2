"use client";
import { useEffect, useRef } from "react";
import { MOVE_NAMES, type MoveName } from "@/collage/contract";
import { Bench, type Ask } from "./bench";
import { isPlayer, type PlayerName } from "./players";
import { drawSheet, layOut } from "./strip";

const isMove = (name: string): name is MoveName => (MOVE_NAMES as readonly string[]).includes(name);
export interface MovesHook { ready: boolean; strip(options: { move: string; who: string[]; columns?: number; wide?: number; from?: number; to?: number; hand?: "L" | "R"; seed?: number; ratio?: number; news?: number; view?: { left: number; right: number; bottom: number; top: number }; rim?: [number, number, number]; head?: boolean }): { width: number; height: number } }
declare global { interface Window { __moves?: MovesHook } }

export function MovesLab(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const [surface, notes] = [canvas.current, over.current];
    if (!surface || !notes) return undefined;
    const bench = new Bench(surface);
    window.__moves = {
      ready: true,
      strip(options) {
        const name = isMove(options.move) ? options.move : "stand";
        const who = options.who.filter(isPlayer) as PlayerName[];
        const extra = { hand: options.hand, seed: options.seed, ...(options.rim ? { rim: options.rim } : {}) };
        const asks: Ask[] = who.map((one) => ({ name, who: one, head: options.head !== false, ...extra }));
        const move = bench.moves.move(name, extra);
        const sheet = layOut(asks, move, options.columns ?? 12, options.wide ?? 160, options.from, options.to, options.view);
        const ratio = options.ratio ?? 1;
        bench.size(sheet.width, sheet.height, ratio);
        for (const board of [surface, notes]) { board.style.width = `${sheet.width}px`; board.style.height = `${sheet.height}px`; }
        notes.width = sheet.width * ratio;
        notes.height = sheet.height * ratio;
        const pen = notes.getContext("2d");
        pen?.scale(ratio, ratio);
        drawSheet(bench, sheet, () => move, pen, options.news ?? 0);
        return { width: sheet.width, height: sheet.height };
      },
    };
    const query = new URLSearchParams(window.location.search);
    window.__moves.strip({ move: query.get("move") ?? "dunk", who: (query.get("who") ?? "muggsy,jordan,manute").split(","), columns: Number(query.get("columns") ?? 12), wide: Number(query.get("wide") ?? 150) });
    return () => { delete window.__moves; bench.dispose(); };
  }, []);
  return (
    <div style={{ background: "#1b1917", minHeight: "100vh", position: "relative" }}>
      <canvas ref={canvas} style={{ position: "absolute", left: 0, top: 0 }} />
      <canvas ref={over} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />
    </div>
  );
}
