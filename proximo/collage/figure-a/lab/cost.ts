import type { WebGLRenderer } from "three";
import { createFigureFactory } from "../factory";
import type { Detail } from "../figure";
import { hold, invite } from "./company";

const ROUNDS = 200;
const MOVES = ["stand", "dribble", "windmill", "jumper"] as const;
const round = (value: number): number => Math.round(value * 100) / 100;

interface Times { median: number; ninetyFive: number; worst: number }
function times(list: readonly number[]): Times {
  const sorted = [...list].sort((a, b) => a - b);
  const at = (share: number): number => round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] as number);
  return { median: at(0.5), ninetyFive: at(0.95), worst: at(1) };
}

export interface Cost {
  machine: string; warmUp: number; shapesPerSecond: number;
  sizes: Record<Detail, { pixels: string; whole: Times; processor: Times; triangles: number; calls: number; pictureBytes: number }>;
  sharedBytes: number;
}

/** Prints two hundred poses at every size and waits for the graphics card after each one. */
export async function cost(renderer: WebGLRenderer, query: URLSearchParams): Promise<Cost> {
  const guests = await invite((query.get("only") ?? "").split(",").filter(Boolean));
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const names = gl.getExtension("WEBGL_debug_renderer_info");
  const start = performance.now();
  const factory = createFigureFactory({ renderer, quality: "high" } as Parameters<typeof createFigureFactory>[0]);
  await factory.ready;
  const warmUp = round(performance.now() - start);
  const pixel = new Uint8Array(4);
  const sizes = {} as Cost["sizes"];
  renderer.info.autoReset = false;
  for (const detail of ["hero", "court", "small"] as const) {
    const figures = guests.map((guest) => factory.figure(guest.look, guest.bones, guest.paint, detail));
    const whole: number[] = []; const processor: number[] = [];
    let triangles = 0; let calls = 0; let pixels = ""; let pictureBytes = 0;
    for (let i = 0; i < ROUNDS + 5; i++) {
      const at = i % figures.length; const guest = guests[at]; const figure = figures[at];
      if (!guest || !figure) continue;
      const { rig } = hold(guest, MOVES[i % MOVES.length] ?? "stand", (i % 23) / 22, { seed: 0.3 });
      renderer.info.reset();
      const from = performance.now();
      const picture = figure.print(rig);
      const sent = performance.now();
      const sheet = figure.target;
      renderer.readRenderTargetPixels(sheet, 0, 0, 1, 1, pixel);
      const done = performance.now();
      triangles = renderer.info.render.triangles; calls = renderer.info.render.calls;
      pixels = `${sheet.width}x${sheet.height}`; pictureBytes = sheet.width * sheet.height * 8;
      /* The first few fill caches and are what warming up is for. */
      if (i >= 5 && picture.width > 0) { whole.push(done - from); processor.push(sent - from); }
    }
    sizes[detail] = { pixels, whole: times(whole), processor: times(processor), triangles, calls, pictureBytes };
    for (const figure of figures) figure.dispose();
  }
  renderer.info.autoReset = true;
  const { sharedBytes } = factory;
  factory.dispose();
  return { machine: names ? String(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)) : "unknown", warmUp, shapesPerSecond: Math.round(1000 / sizes.court.whole.median), sizes, sharedBytes };
}
