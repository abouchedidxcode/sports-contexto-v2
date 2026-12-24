import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Vector4, type IUniform } from "three";
import type { Palette } from "../../contract";
import { follow, leafShader, type Leaf } from "../book/leaf";
import { FREE_Z, PAGE_LENGTH, SPINE_Z, WING_X } from "../layout";
import { backUniforms, dressBack, PAGE_BACK } from "../print/back";
import type { Plate } from "../print/plate";
import { RIPPED } from "../print/ripped";
import type { Shade } from "../print/shade";

/**
 * The cover as one sheet of paper: the printed picture on its front, on its inside torn strips in the colours of what comes next, and below
 * the hem nothing, because the first wall is glued there.
 */
export interface Lid {
  readonly mesh: Mesh;
  /** The inside. */
  dress(palette: Palette): void;
  /** Show what the plate has now. */
  show(plate: Plate): void;
  /** `middle`: half the width between the flaps. As long as they are folded under the cover their print is all there is to see of its back. */
  pose(middle: number): void;
  dispose(): void;
}

/** The cover counts this much closer to the camera than it is. */
export const LID_FIRST = 0.7;

export function createLid(shade: Shade, page: Leaf): Lid {
  const back = backUniforms();
  const uniforms: { [name: string]: IUniform } = { ...shade.uniforms, ...back, uMiddle: { value: 5.2 }, uOpen: { value: 0 }, uPlate: { value: null }, uPlateAt: { value: new Vector4(-1, -1, 2, 2) } };
  /* Before anybody builds the program: what a material does not have by then is never sent to the card. */
  follow(uniforms, page);
  const material = new ShaderMaterial({
    uniforms, side: DoubleSide, transparent: true,
    vertexShader: /* glsl */ `
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
uniform float uMiddle;
${leafShader()}
void main() {
  /* 0 to 1 is the part between the flaps, 1 to 2 a flap, so that a row of corners always lies exactly on the fold. */
  float out2 = abs(position.x);
  float across = sign(position.x) * (out2 < 1.0 ? out2 * uMiddle : uMiddle + (out2 - 1.0) * (${WING_X.toFixed(1)} - uMiddle));
  vec3 q = vec3(across, 0.0, ${((FREE_Z + SPINE_Z) / 2).toFixed(3)} - position.y);
  vAt = q.xz;
  vec3 n = vec3(0.0, 1.0, 0.0);
  vec4 placed = modelMatrix * vec4(onLeaf(q, n), 1.0);
  vWorld = placed.xyz;
  vFace = mat3(modelMatrix) * n;
  vec4 seen = viewMatrix * placed;
  gl_Position = projectionMatrix * seen;
  /* Whatever is folded up under the cover stays under it. */
  float near = out2 > 1.0 ? 0.0 : ${LID_FIRST.toFixed(2)} * smoothstep(0.1, 0.5, dot(normalize(vFace), normalize(cameraPosition - vWorld)));
  if (near > 0.0) { vec4 nearer = projectionMatrix * (seen + vec4(0.0, 0.0, near, 0.0)); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
}`,
    fragmentShader: /* glsl */ `
${shade.glsl}
uniform float uMiddle;
uniform float uOpen; // 1 as soon as the flaps begin to move
uniform sampler2D uPlate;
uniform vec4 uPlateAt;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
${RIPPED}
${PAGE_BACK}
void main() {
  float past = abs(vAt.x) - uMiddle;
  if (past > 0.0 && uOpen < 0.5) discard;
  vec2 at = vAt;
  bool folded = uOpen < 0.5 && !gl_FrontFacing && uMiddle < ${(WING_X - 0.5).toFixed(1)};
  if (folded) {
    /* The right flap lies on top, and beside its free end a strip of the left one is left. */
    float right = uMiddle - at.x;
    bool top = right < ${WING_X.toFixed(1)} - uMiddle;
    past = top ? right : at.x + uMiddle;
    at.x = (top ? 1.0 : -1.0) * (uMiddle + past);
  }
  pkTouch(at);
  vec3 n = past > 0.0 && !folded ? faceAt(vWorld) : normalize(vFace) * (gl_FrontFacing ? 1.0 : -1.0);
  if (gl_FrontFacing && past < 0.0) {
    vec2 uv = (at - uPlateAt.xy) / uPlateAt.zw;
    if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) discard;
    vec3 tone = texture2D(uPlate, vec2(uv.x, 1.0 - uv.y)).rgb;
    tone *= 1.0 + (dot(n, pkToLight) - pkToLight.y) * 0.62;
    pkFinish(pkShade(tone, pkLight(vWorld, n), at), 1.0);
    return;
  }
  /* Folded under, the front of a flap looks out. Open, the back runs on over its whole width. */
  vec4 back = folded || (past > 0.0 && gl_FrontFacing) ? flapBack(at, past, at.x < 0.0 ? 5.0 : 9.0) : pageBack(at, at.x, at.y - SPINE, 2.0, uHem);
  if (back.a < 0.01) discard;
  back.rgb *= 1.0 + (dot(n, pkToLight) - 0.55) * 0.5;
  pkFinish(pkShade(back.rgb, pkLight(vWorld, n), at), back.a);
}`,
  });
  const geometry = new PlaneGeometry(4, PAGE_LENGTH, 32, 40);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.name = "cover";
  return {
    mesh,
    dress(palette) { dressBack(back, palette); },
    show(plate) { (uniforms.uPlate as IUniform).value = plate.texture; (uniforms.uPlateAt as IUniform).value = plate.area; },
    pose(middle) {
      (uniforms.uMiddle as IUniform).value = middle;
      (uniforms.uOpen as IUniform).value = Math.max(page.gates.x, page.gates.y) > -Math.PI + 1e-3 ? 1 : 0;
    },
    dispose() { geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
