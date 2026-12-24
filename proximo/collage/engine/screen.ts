import { WebGLRenderer, type Camera, type Scene, type Texture } from "three";
import { report } from "./report";

/** The graphics card as the stage sees it. */
export interface Screen {
  readonly renderer: WebGLRenderer;
  /** The card forgot everything and has not come back yet. */
  readonly lost: boolean;
  /** The size to draw in from the next picture on. Changing a canvas wipes it, so it only happens right before the picture that fills it again. */
  resize(width: number, height: number, ratio: number): void;
  /** Takes over the size that was asked for. Call before anything is drawn on the canvas. */
  fit(): void;
  /** Start counting a new frame. Parts that draw into textures of their own are counted too. */
  begin(): void;
  draw(scene: Scene, camera: Camera): void;
  /** Builds every program the scene needs without stopping the page. */
  warm(scene: Scene, camera: Camera): Promise<void>;
  upload(texture: Texture): void;
  readonly sharpness: number;
  readonly counts: { calls: number; triangles: number; textures: number; programs: number };
  dispose(): void;
}

const SHARPNESS = 4;
/** From this many pixels per point on the edges are fine enough without multisampling, which would take four times the memory and closes tabs on phones. */
const DENSE = 1.75;
export const wantsMultisampling = (deviceRatio: number): boolean => deviceRatio < DENSE;

export function createScreen(canvas: HTMLCanvasElement, night: string, onRestore: () => void): Screen {
  const antialias = wantsMultisampling(window.devicePixelRatio || 1);
  const renderer = new WebGLRenderer({ canvas, antialias, alpha: false, depth: true, stencil: false, powerPreference: "high-performance" });
  /* A canvas keeps its context when a stage goes and another one comes. The new one takes every setting for untouched, so it has to be. */
  renderer.resetState();
  renderer.setClearColor(night, 1);
  renderer.info.autoReset = false;
  const counts = { calls: 0, triangles: 0, textures: 0, programs: 0 };
  let lost = false;
  const wanted = { width: 0, height: 0, ratio: 0 };
  const now = { width: 0, height: 0, ratio: 0 };
  const onLost = (): void => { lost = true; };
  const onBack = (): void => { lost = false; onRestore(); };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onBack);

  return {
    renderer, counts,
    get lost() { return lost; },
    sharpness: Math.min(SHARPNESS, renderer.capabilities.getMaxAnisotropy()),
    resize(width, height, ratio) { wanted.width = width; wanted.height = height; wanted.ratio = ratio; },
    fit() {
      if (wanted.width === 0 || (wanted.width === now.width && wanted.height === now.height && wanted.ratio === now.ratio)) return;
      Object.assign(now, wanted);
      renderer.setDrawingBufferSize(now.width, now.height, now.ratio);
    },
    begin: () => renderer.info.reset(),
    draw(scene, camera) {
      if (lost) return;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      counts.calls = renderer.info.render.calls;
      counts.triangles = renderer.info.render.triangles;
      counts.textures = renderer.info.memory.textures;
      counts.programs = renderer.info.programs?.length ?? 0;
    },
    async warm(scene, camera) {
      if (lost) return;
      try { await renderer.compileAsync(scene, camera); } catch (error) { report(error, "building programs"); }
    },
    upload: (texture) => renderer.initTexture(texture),
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onBack);
      renderer.dispose();
      /* React may mount again on the same canvas, which keeps its context. Only a canvas that has left the page gives it back. */
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss(); }, 0);
    },
  };
}
