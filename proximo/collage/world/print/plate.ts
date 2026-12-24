import { LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, PlaneGeometry, ShaderMaterial, Vector4, WebGLRenderTarget, type BufferGeometry, type Texture, type WebGLRenderer } from "three";
import type { StageContext } from "../../contract";
import type { Box, Pen } from "../pen/pen";
import type { PenInk } from "../pen/ink";

/**
 * A printed sheet. A drawing made with the pen is printed once into a picture, exactly as sharp as the window needs it. After that the page may
 * bend as it likes: a picture has no layers that could cut through each other.
 */
export interface Plate {
  readonly texture: Texture | null;
  /** Left, far edge, width and depth of what is on it, on the flat page. */
  readonly area: Vector4;
  /** `sharp` is how many dots of the screen one unit of the page fills. Asking for the same `name` again costs nothing. */
  print(name: string, box: Box, sharp: number, ink: PenInk, draw: () => Pen): void;
  /** Gives the memory back. The next `print` draws again. */
  release(): void;
  /** After a lost graphics context. */
  restore(): void;
}

const LARGEST = 2560;
const MOST_DOTS = 4_400_000;
/** Everything is drawn twice as large in strips and scaled down, which gives smooth edges without a large buffer. */
const FINER = 2;
const STRIP = 512;

const COPY = {
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D uFrom; uniform float uShare; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uFrom, vec2(vUv.x, vUv.y * uShare)).rgb, 1.0); }`,
};

function press(renderer: WebGLRenderer, target: WebGLRenderTarget, box: Box, geometry: BufferGeometry, ink: PenInk): void {
  const { width, height } = target;
  const large = new WebGLRenderTarget(width * FINER, STRIP * FINER, { depthBuffer: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace });
  const drawing = new Mesh(geometry, ink.material);
  const copy = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ ...COPY, uniforms: { uFrom: { value: large.texture }, uShare: { value: 1 } }, depthTest: false, depthWrite: false, blending: NoBlending }));
  drawing.frustumCulled = copy.frustumCulled = false;
  const camera = new OrthographicCamera(box.left, box.right, 1, -1, 0.1, 100);
  camera.position.set(0, 50, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const before = renderer.getRenderTarget();
  const { autoClear } = renderer;
  renderer.autoClear = true;
  const unit = (box.bottom - box.top) / height;
  for (let row = 0; row < height; row += STRIP) {
    const tall = Math.min(STRIP, height - row);
    /* Rows are counted from the near edge of the page, the way a picture is counted from below. */
    camera.bottom = -(box.bottom - row * unit);
    camera.top = -(box.bottom - (row + STRIP) * unit);
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(large);
    renderer.render(drawing, camera);
    target.viewport.set(0, row, width, tall);
    target.scissor.set(0, row, width, tall);
    target.scissorTest = true;
    (copy.material.uniforms.uShare as { value: number }).value = tall / STRIP;
    renderer.setRenderTarget(target);
    renderer.render(copy, camera);
  }
  renderer.setRenderTarget(before);
  renderer.autoClear = autoClear;
  copy.geometry.dispose();
  copy.material.dispose();
  large.dispose();
}

export function createPlate(stage: StageContext): Plate {
  const { renderer } = stage;
  const area = new Vector4(-1, -1, 2, 2);
  let target: WebGLRenderTarget | null = null;
  let last: { name: string; again: () => void } | null = null;

  const release = (): void => { target?.dispose(); target = null; last = null; };
  return {
    area,
    get texture() { return target?.texture ?? null; },
    print(name, box, sharp, ink, draw) {
      if (last?.name === name) return;
      release();
      const [wide, deep] = [box.right - box.left, box.bottom - box.top];
      const most = Math.min(sharp, LARGEST / Math.max(wide, deep), Math.sqrt(MOST_DOTS / (wide * deep)));
      const [width, height] = [Math.max(16, Math.round(wide * most)), Math.max(16, Math.round(deep * most))];
      const again = (): void => {
        target?.dispose();
        target = new WebGLRenderTarget(width, height, {
          depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()),
        });
        const geometry = draw().finish();
        press(renderer, target, box, geometry, ink);
        geometry.dispose();
      };
      area.set(box.left, box.top, wide, deep);
      last = { name, again };
      again();
    },
    release,
    restore() { last?.again(); },
  };
}
