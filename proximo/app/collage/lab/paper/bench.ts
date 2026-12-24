import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, NoToneMapping, PerspectiveCamera, Scene, SRGBColorSpace, Texture, TextureLoader, WebGLRenderer } from "three";
import type { PaperKit, Quality, StageClock } from "@/collage/contract";
import { createPaperKit } from "@/collage/paper";
import { seeded } from "@/collage/paper/seed";
import { SCENES } from "./scenes";

export interface Bench {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  paper: PaperKit;
  clock: StageClock;
  random(): number;
  query: URLSearchParams;
  texture(path: string, colour?: boolean): Promise<Texture | null>;
  json<T>(path: string): Promise<T | null>;
  /** Keep this many world units in view, whatever the window. */
  frame(target: readonly [number, number, number], width: number, height: number, pitch: number, yaw?: number, lens?: number): void;
}

export type BenchScene = (bench: Bench) => Promise<(clock: StageClock) => void>;

export interface PaperHook { ready: boolean; step(seconds: number): void; info(): { calls: number; triangles: number; textures: number; geometries: number; programs: number; frameMs: number }; bench: Bench }
declare global { interface Window { __paper?: PaperHook } }

export function startBench(canvas: HTMLCanvasElement, name: string, query: URLSearchParams): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: query.get("aa") !== "0", alpha: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3));
  renderer.setClearColor(query.get("sky") ?? "#1b1917");
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 80);
  const random = seeded(Number(query.get("seed") ?? 7));
  const quality = (query.get("quality") ?? "high") as Quality;
  const paper = createPaperKit({ renderer, scene, quality, calm: false, random });
  if (query.get("hem") === "0") scene.getObjectByName("paper-hem")?.layers.disableAll();
  const clock = { now: 0, delta: 0, step: 0, stepped: true, rate: Number(query.get("rate") ?? 1), real: 0, pose: 0, strike: (): void => undefined };
  const loader = new TextureLoader();
  let view: Parameters<Bench["frame"]> | null = null;
  const aim = (): void => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    if (view) {
      const [target, wide, tall, pitch, yaw = 0, lens = 26] = view;
      camera.fov = lens;
      const half = Math.tan((lens * Math.PI) / 360);
      const distance = Math.max(tall / 2 / half, wide / 2 / (half * camera.aspect));
      const p = (pitch * Math.PI) / 180;
      const y = (yaw * Math.PI) / 180;
      camera.position.set(target[0] + Math.sin(y) * Math.cos(p) * distance, target[1] + Math.sin(p) * distance, target[2] + Math.cos(y) * Math.cos(p) * distance);
      camera.lookAt(target[0], target[1], target[2]);
    }
    camera.updateProjectionMatrix();
  };
  const bench: Bench = {
    scene, camera, renderer, paper, clock, random, query,
    texture: async (path, colour = false) => {
      try {
        const texture = await loader.loadAsync(`/collage/${path}`);
        texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
        texture.minFilter = LinearMipmapLinearFilter;
        texture.magFilter = LinearFilter;
        texture.anisotropy = 4;
        return texture;
      } catch { return null; }
    },
    json: async <T,>(path: string): Promise<T | null> => { try { const reply = await fetch(`/collage/${path}`); return reply.ok ? ((await reply.json()) as T) : null; } catch { return null; } },
    frame: (...next) => { view = next; aim(); },
  };
  let update: ((clock: StageClock) => void) | null = null;
  let live = true;
  let request = 0;
  let last = performance.now();
  let cost = 0;
  const advance = (seconds: number): void => {
    clock.delta = seconds * clock.rate;
    clock.now += clock.delta;
    clock.real = seconds;
    const step = Math.floor(clock.now * 12 + 1e-6) / 12;
    clock.stepped = step !== clock.step || clock.now === 0;
    clock.step = step;
    if (clock.stepped) clock.pose++;
    const from = performance.now();
    update?.(clock);
    paper.update(clock);
    renderer.render(scene, camera);
    cost = performance.now() - from;
  };
  const hook: PaperHook = { ready: false, step: advance, info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs?.length ?? 0, frameMs: cost }), bench };
  window.__paper = hook;
  const byHand = query.get("hand") === "1";
  const loop = (now: number): void => {
    if (!live) return;
    advance(Math.min(0.05, (now - last) / 1000));
    last = now;
    request = requestAnimationFrame(loop);
  };
  aim();
  window.addEventListener("resize", aim);
  void Promise.resolve(paper.ready).then(() => (SCENES[name] ?? SCENES["figures"] as BenchScene)(bench)).then((next) => {
    if (!live) return;
    update = next;
    advance(0);
    advance(0);
    hook.ready = true;
    if (!byHand) { last = performance.now(); request = requestAnimationFrame(loop); }
  });
  return () => {
    live = false;
    cancelAnimationFrame(request);
    window.removeEventListener("resize", aim);
    paper.dispose();
    renderer.dispose();
  };
}
