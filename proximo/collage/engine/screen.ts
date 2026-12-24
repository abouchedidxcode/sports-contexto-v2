import { WebGLRenderer, type Camera, type Scene, type Texture } from "three";
import { report } from "./report";

/** The graphics card as the stage sees it. */
export interface Screen {
  readonly renderer: WebGLRenderer;
  /** The card forgot everything and has not come back yet. */
  readonly lost: boolean;
  resize(width: number, height: number, ratio: number): void;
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

export function createScreen(canvas: HTMLCanvasElement, night: string, onRestore: () => void): Screen {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, depth: true, stencil: false, powerPreference: "high-performance" });
  renderer.setClearColor(night, 1);
  renderer.info.autoReset = false;
  const counts = { calls: 0, triangles: 0, textures: 0, programs: 0 };
  let lost = false;
  let [wide, tall, dense] = [0, 0, 0];
  const onLost = (): void => { lost = true; };
  const onBack = (): void => { lost = false; onRestore(); };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onBack);

  return {
    renderer, counts,
    get lost() { return lost; },
    sharpness: Math.min(SHARPNESS, renderer.capabilities.getMaxAnisotropy()),
    resize(width, height, ratio) {
      if (width === wide && height === tall && ratio === dense) return;
      [wide, tall, dense] = [width, height, ratio];
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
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
