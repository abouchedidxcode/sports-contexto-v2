import { BufferAttribute, BufferGeometry, Mesh, OrthographicCamera, Scene } from "three";
import type { Material, WebGLRenderer, WebGLRenderTarget } from "three";

const screen = new BufferGeometry();
screen.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const table = new Scene();
table.matrixWorldAutoUpdate = false;
const sheet = new Mesh(screen);
sheet.frustumCulled = false;
table.add(sheet);

/** Draw one picture into a texture and put the renderer back as it was. */
export function bake(renderer: WebGLRenderer, material: Material, target: WebGLRenderTarget): void {
  const before = renderer.getRenderTarget();
  sheet.material = material;
  renderer.setRenderTarget(target);
  renderer.render(table, eye);
  renderer.setRenderTarget(before);
}

export const SCREEN_VERTEX = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
