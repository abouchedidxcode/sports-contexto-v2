import { Mesh, PlaneGeometry, ShaderMaterial, Vector4, type IUniform } from "three";
import type { Shade } from "../print/shade";
import { FREE_Z, SPINE_Z } from "../layout";

/** Height of the desk below the page that lies on top of the book. */
export const DESK_Y = -0.34;

const num = (value: number): string => value.toFixed(3);

const VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() { vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; }`;

/** Black construction paper: folded in four once, rubbed at the folds, pinned down with staples. The book throws a soft shadow on it. */
const FRAGMENT = (shade: string): string => /* glsl */ `
${shade}
uniform vec4 uBook; // half width, near edge, how thick the shadow is, unused
varying vec3 vWorld;
float fold(float off, float sway) { return 1.0 - smoothstep(0.0, 0.035 + fwidth(off), abs(off + sway)); }
void main() {
  vec2 at = vWorld.xz;
  vec2 turned = vec2(at.x * 0.94 + at.y * 0.34, at.y * 0.94 - at.x * 0.34);
  pkTouch(turned * 0.36);
  float broad = texture2D(pkStock, turned * 0.021 + 0.3).a - 0.5;
  vec3 tone = pkBlack(1.0) * (1.0 + broad * 0.5);
  float sway = (texture2D(pkStock, at * 0.05).a - 0.5) * 0.32;
  float worn = smoothstep(0.30, 0.75, texture2D(pkStock, at * 0.31).a);
  float long2 = fold(at.x - 4.1 + at.y * 0.03, sway), wide = fold(at.y - 21.5 + at.x * 0.05, sway);
  float shine = clamp((at.x - 4.1 + at.y * 0.03 + sway) * 2.0, -1.0, 1.0);
  tone *= 1.0 + 0.13 * shine * exp(-abs(at.x - 4.1 + at.y * 0.03) * 0.7);
  tone = mix(tone, vec3(0.62, 0.60, 0.56), max(long2, wide) * worn * 0.62);
  vec2 past = max(abs(at - vec2(0.0, ${num((FREE_Z + SPINE_Z) / 2)}) - vec2(0.22, 0.16)) - vec2(uBook.x, uBook.y - ${num((FREE_Z + SPINE_Z) / 2)}), 0.0);
  float near = exp(-length(past) * 1.5) * uBook.z;
  tone *= 1.0 - 0.72 * near;
  float far = length(at - vec2(0.0, 5.0));
  tone = mix(tone, vec3(0.106, 0.098, 0.090), smoothstep(26.0, 60.0, far) * 0.8);
  tone = pkShade(tone, pkLight(vWorld, vec3(0.0, 1.0, 0.0)), at);
  pkFinish(tone, 1.0);
}`;

export interface Desk {
  readonly mesh: Mesh;
  /** How large the book lies there and how high, for its shadow. */
  book(halfWidth: number, nearEdge: number, thick: number): void;
  dispose(): void;
}

export function createDesk(shade: Shade): Desk {
  const book = new Vector4(15, FREE_Z, 1, 0);
  const uniforms: { [name: string]: IUniform } = { ...shade.uniforms, uBook: { value: book } };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT(shade.glsl) });
  const geometry = new PlaneGeometry(260, 200);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(0, DESK_Y, 10);
  mesh.name = "desk";
  mesh.renderOrder = 20;
  return {
    mesh,
    book(halfWidth, nearEdge, thick) { book.set(halfWidth, nearEdge, thick, 0); },
    dispose() { geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
