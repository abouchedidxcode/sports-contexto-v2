import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type IUniform } from "three";
import { COVER_PALETTE, type AnswerView, type StageClock, type StageContext } from "../../contract";
import { FREE_Z, PAGE_LENGTH, SPINE_Z } from "../layout";
import { rgb } from "../print/colour";
import type { Shade } from "../print/shade";
import { follow, leafShader, type Leaf } from "./leaf";

/** The front of the magazine. */
export interface Cover {
  readonly root: Group;
  dress(chain: readonly AnswerView[], half: number): void;
  /** Follow this page. `landed` 0 to 1 is how far the magazine has come down on the desk. */
  pose(page: Leaf, landed: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}

export function createCover(_stage: StageContext, shade: Shade): Cover {
  const root = new Group();
  const geometry = new PlaneGeometry(1, 1, 16, 34);
  const uniforms: { [name: string]: IUniform } = { ...shade.uniforms, uHalf: { value: 5.2 }, uGround: { value: new Vector3(...rgb(COVER_PALETTE.spot1)) }, uCream: { value: new Vector3(...rgb(COVER_PALETTE.cream)) } };
  const material = new ShaderMaterial({
    uniforms, side: DoubleSide,
    vertexShader: /* glsl */ `
uniform float uHalf;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
${leafShader()}
void main() {
  vec3 q = vec3(position.x * 2.0 * uHalf, 0.0, ${((FREE_Z + SPINE_Z) / 2).toFixed(3)} - position.y * ${PAGE_LENGTH.toFixed(3)});
  vAt = q.xz;
  vec3 n = vec3(0.0, 1.0, 0.0);
  vec4 world = modelMatrix * vec4(onLeaf(q, n), 1.0);
  vWorld = world.xyz;
  vFace = mat3(modelMatrix) * n;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
    fragmentShader: /* glsl */ `
${shade.glsl}
uniform float uHalf;
uniform vec3 uGround;
uniform vec3 uCream;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
void main() {
  if (!gl_FrontFacing) discard;
  pkTouch(vAt);
  vec3 tone = pkInk(pkPaper(uCream, 0.7), uGround, 1.0);
  tone = pkShade(tone, pkLight(vWorld, normalize(vFace)), vAt);
  pkFinish(tone, 1.0);
}`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  root.visible = false;
  return {
    root,
    dress(_chain, half) { (uniforms.uHalf as IUniform).value = half; },
    pose(page) { follow(uniforms, page); },
    update: () => undefined,
    dispose() { geometry.dispose(); material.dispose(); root.removeFromParent(); },
  };
}
