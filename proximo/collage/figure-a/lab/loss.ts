import type { WebGLRenderer } from "three";
import { createFigureFactory, type Workshop } from "../factory";
import { hold, invite } from "./company";

/** Pulls the plug of the graphics card, puts it back in and looks whether the same picture comes out again. */
export async function loss(renderer: WebGLRenderer, query: URLSearchParams): Promise<{ before: number; after: number; different: number; share: number }> {
  const [guest] = await invite((query.get("only") ?? "").split(",").filter(Boolean).slice(0, 1));
  if (!guest) throw new Error("nobody came");
  const factory: Workshop = createFigureFactory({ renderer, quality: "high" } as Parameters<typeof createFigureFactory>[0]);
  await factory.ready;
  const figure = factory.figure(guest.look, guest.bones, guest.paint, "court");
  figure.print(hold(guest, "windmill", 0.6, { seed: 0.3 }).rig);
  const { width, height } = figure.target;
  const read = (): Uint8Array => { const data = new Uint8Array(width * height * 4); renderer.readRenderTargetPixels(figure.target, 0, 0, width, height, data); return data; };
  const inked = (data: Uint8Array): number => data.reduce((sum, value, i) => sum + (i % 4 === 0 && value > 0 ? 1 : 0), 0);
  const first = read();
  const gl = renderer.getContext(); const plug = gl.getExtension("WEBGL_lose_context");
  if (!plug) throw new Error("this browser cannot lose its context on purpose");
  const canvas = renderer.domElement;
  const heard = (name: string): Promise<void> => new Promise((resolve) => { canvas.addEventListener(name, () => resolve(), { once: true }); });
  const lost = heard("webglcontextlost"); plug.loseContext(); await lost;
  await new Promise((resolve) => { window.setTimeout(resolve, 60); });
  const back = heard("webglcontextrestored"); plug.restoreContext(); await back;
  await new Promise((resolve) => { window.setTimeout(resolve, 60); });
  factory.restore();
  const second = read();
  let different = 0;
  for (let i = 0; i < first.length; i++) if (Math.abs((first[i] as number) - (second[i] as number)) > 8) different++;
  const answer = { before: inked(first), after: inked(second), different, share: different / first.length };
  factory.dispose();
  return answer;
}
