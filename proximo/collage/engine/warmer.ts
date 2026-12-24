import type { Camera, Mesh, Object3D, Scene, WebGLRenderer } from "three";
import { report } from "./report";

/**
 * Draws things once where nobody sees them. A graphics card builds the last part of a program, and takes in geometry and pictures, only at the
 * first real draw, and that is the stumble people feel when something pops up. The warm-up draws go to the canvas itself, right before the
 * picture that wipes them out, because a program made for a texture is a different program.
 */
export interface Warmer {
  warm(root: Object3D): Promise<void>;
  /** Draw waiting meshes until the time is used up. Call right before the picture. */
  update(milliseconds: number): void;
  readonly busy: boolean;
  dispose(): void;
}

interface Job { meshes: Mesh[]; settle: () => void }

const isMesh = (object: Object3D): object is Mesh => (object as Partial<Mesh>).isMesh === true && (object as Mesh).geometry !== undefined;

export function createWarmer(renderer: WebGLRenderer, scene: Scene, camera: Camera, lost: () => boolean): Warmer {
  const jobs: Job[] = [];
  let compiling = 0;
  let gone = false;

  const draw = (mesh: Mesh): void => {
    const { visible, frustumCulled } = mesh;
    mesh.visible = true;
    mesh.frustumCulled = false;
    try { renderer.render(mesh, camera); } catch (error) { report(error, "warming up"); }
    mesh.visible = visible;
    mesh.frustumCulled = frustumCulled;
  };

  return {
    get busy() { return compiling > 0 || jobs.length > 0; },
    async warm(root) {
      if (gone) return;
      compiling += 1;
      try { if (!lost()) await renderer.compileAsync(root, camera, scene); } catch (error) { report(error, "building programs"); }
      compiling -= 1;
      if (gone) return;
      const meshes: Mesh[] = [];
      root.traverse((object) => { if (isMesh(object)) meshes.push(object); });
      if (meshes.length === 0) return;
      await new Promise<void>((settle) => { jobs.push({ meshes, settle }); });
    },
    update(milliseconds) {
      if (jobs.length === 0 || lost()) return;
      const started = performance.now();
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      while (jobs.length > 0 && performance.now() - started < milliseconds) {
        const job = jobs[0] as Job;
        const mesh = job.meshes.pop();
        if (mesh) draw(mesh);
        if (job.meshes.length === 0) { jobs.shift(); job.settle(); }
      }
      renderer.setScissorTest(false);
      renderer.autoClear = autoClear;
    },
    dispose() { gone = true; for (const job of jobs.splice(0)) job.settle(); },
  };
}
