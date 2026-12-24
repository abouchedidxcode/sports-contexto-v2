import { WebGLRenderer } from "three";
import type { Paint } from "../../contract";
import { bonesFor } from "../../moves/bones";
import { Bench, PrintedFigure } from "../figure";
import { Printer } from "../print/printer";
import { bendRig, DUNK, STANCE, STAND } from "./bend";
import { clay } from "./clay";
import { cost } from "./cost";
import { loss } from "./loss";
import { action, phone, seven, strip } from "./pages";
import { PEOPLE } from "./people";
import { Sheet } from "./sheet";

interface Handle { ready: boolean; error: string | null; png(): string; facts?: unknown }
declare global { interface Window { __figureA?: Handle } }

const ORANGE: Paint = { skin: "#8a5a3c", jersey: "#1a7fc4", trim: "#f2661f", piping: "#f4e9d0", code: "CHI" };

export function runLab(canvas: HTMLCanvasElement, query: URLSearchParams): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(1);
  renderer.autoClear = false;
  const handle: Handle = { ready: false, error: null, png: () => canvas.toDataURL("image/png") };
  window.__figureA = handle;
  const work = async (): Promise<void> => {
    const sheet = query.get("sheet") ?? "clay";
    const who = PEOPLE[(query.get("who") ?? "jordan") as keyof typeof PEOPLE];
    const wide = Number(query.get("w") ?? 2800); const tall = Number(query.get("h") ?? 1300);
    if (sheet === "clay") {
      renderer.autoClear = true;
      const view = (query.get("view") ?? "-0.6,-0.06,1.2").split(",").map(Number) as unknown as readonly [number, number, number, number];
      const bend = { stand: STAND, stance: STANCE, dunk: DUNK }[query.get("pose") ?? "stand"] ?? STAND;
      const spins = (query.get("spins") ?? "0,45,90,180").split(",").map(Number);
      clay(renderer, spins.map((spin) => ({ bones: bonesFor(who), bend, spin, view })), wide, tall);
    }
    if (sheet === "first") {
      const page = new Sheet(renderer, wide, tall);
      const printer = new Printer(renderer, 2);
      const bench = new Bench(printer);
      const bones = bonesFor(who);
      const poses = [STAND, STANCE, DUNK];
      poses.forEach((bend, i) => {
        const figure = new PrintedFigure(printer, bench, who, bones, ORANGE, [1024, 1280, 1.5]);
        const picture = figure.print(bendRig(bones, bend));
        page.lay(picture, { x: (wide * (i + 0.5)) / poses.length, y: 90, scale: Number(query.get("scale") ?? 560), news: 1, seed: i });
        figure.dispose();
      });
    }
    if (sheet === "plates") {
      const page = new Sheet(renderer, wide, tall);
      const printer = new Printer(renderer, 2);
      const figure = new PrintedFigure(printer, new Bench(printer), who, bonesFor(who), ORANGE, [1024, 1280, 1.5]);
      const bend = { stand: STAND, stance: STANCE, dunk: DUNK }[query.get("pose") ?? "stand"] ?? STAND;
      const picture = figure.print(bendRig(bonesFor(who), bend));
      const plates = printer.last; const high = tall; const broad = (tall * 1024) / 1280;
      if (plates) { page.raw(plates.textures[0] as never, 0, 0, broad, high); page.raw(plates.textures[1] as never, broad, 0, broad, high); page.raw(picture.flats, broad * 2, 0, broad, high); }
      page.raw(picture.ink, broad * 3, 0, broad, high);
    }
    if (sheet === "cost") handle.facts = await cost(renderer, query);
    if (sheet === "loss") handle.facts = await loss(renderer, query);
    const pages = { seven, action, strip, phone } as const;
    if (sheet in pages) await pages[sheet as keyof typeof pages](renderer, wide, tall, query);
    handle.ready = true;
  };
  /* React mounts twice while developing, on the same canvas. Only the second mount may draw, or both renderers fight over one context. */
  const start = window.setTimeout(() => { work().catch((error: unknown) => { handle.error = error instanceof Error ? `${error.message}\n${error.stack ?? ""}` : String(error); handle.ready = true; }); }, 0);
  return () => { window.clearTimeout(start); renderer.dispose(); };
}
