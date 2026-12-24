import { DoubleSide, MeshBasicMaterial, ShaderMaterial, Vector3, type Material } from "three";
import type { PaperShade } from "../../contract/paper";
import { printColour } from "../../paper/press/material";

/** What a strip of the net is printed as. Bigger numbers lie further in front, so ink never covers the rope that crosses over it. */
export const KIND = { shadow: 0, border: 1, ink: 2, rope: 3, rim: 4 } as const;

const VERTEX = /* glsl */ `
attribute vec3 way;   // where the line runs here
attribute vec4 look;  // side -1 or 1, half width, kind, distance along the line
attribute float fade;
uniform float uTall;  // height of the picture in pixels
varying float vSide;
varying float vHalf;
varying float vKind;
varying float vAlong;
varying float vFade;
varying vec3 vPlace;
void main() {
  vec4 eye = modelViewMatrix * vec4(position, 1.0);
  /* A drawn line keeps its width from wherever it is seen. */
  vec3 run = mat3(modelViewMatrix) * way;
  vec2 across = normalize(vec2(-run.y, run.x) + vec2(1e-5, 0.0));
  /* Small in the picture the rope gets fatter and its ink finer, as type cut for small print, or the net would turn grey. */
  float small = clamp(1.25 - projectionMatrix[1][1] * uTall * 0.5 / -eye.z / 260.0, 0.0, 1.0);
  float broad = look.z > 2.5 ? (look.z < 3.5 ? 1.0 + 0.34 * small : 1.0) : (look.y < 0.031 ? 1.0 + 0.04 * small : 1.0);
  if (look.z > 1.5) eye.xy += across * look.x * look.y * broad;
  eye.z += (look.z - 2.0) * 0.004;
  vSide = look.x; vHalf = look.y * broad; vKind = look.z; vAlong = look.w; vFade = fade; vPlace = position;
  gl_Position = projectionMatrix * eye;
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uRope;
uniform vec3 uSpot;
uniform float uChain;
varying float vSide;
varying float vHalf;
varying float vKind;
varying float vAlong;
varying float vFade;
varying vec3 vPlace;
/* 1 inside an oval, with a soft edge of one pixel. */
float inside(vec2 at) { float far = dot(at, at); return clamp((1.0 - far) / max(fwidth(far), 0.0001) + 0.5, 0.0, 1.0); }
void main() {
  float kind = floor(vKind + 0.5);
  pkTouch(kind < 1.5 || kind > 3.5 ? vPlace.xy * 1.3 + vec2(vPlace.z, 0.0) : vec2(vAlong, vSide * vHalf) * 1.7);
  float width = max(fwidth(vSide), 0.0001);
  float edge = clamp((1.0 - abs(vSide)) / width, 0.0, 1.0);
  vec3 colour;
  float alpha = edge * vFade;
  if (kind < 0.5) {
    float far = 1.0 - clamp(vSide * 0.5 + 0.5, 0.0, 1.0);
    pkFinish(vec3(0.03, 0.02, 0.016), far * far * 0.5 * vFade);
    return;
  }
  if (kind < 1.5) {
    colour = pkPaper(uPaper, 0.3) * mix(1.0, 0.86, smoothstep(0.55, 1.0, vSide));
    alpha = clamp((1.0 - vSide) / width, 0.0, 1.0) * vFade;
  } else if (kind < 2.5) {
    colour = uInk * (1.0 + pkGrain.x * 0.35);
    alpha *= 1.0 - 0.35 * smoothstep(0.55, 1.1, pkGrain.x);
  } else if (kind < 3.5) {
    colour = pkPaper(uRope, 0.15) * mix(0.72, 1.0, vFade);
    /* A chain: one link lies flat with a hole in it, the next is seen from its edge. */
    float along = fract(vAlong * 15.0);
    float flat_ = inside(vec2((along - 0.35) / 0.35, vSide)) * (1.0 - inside(vec2((along - 0.35) / 0.2, vSide / 0.42)));
    float steel = max(flat_, inside(vec2((along - 0.82) / 0.2, vSide / 0.5)));
    colour = mix(colour, uInk, uChain * (1.0 - steel));
  } else {
    colour = pkInk(pkPaper(uPaper, 0.2), uSpot, 1.0 - 0.7 * smoothstep(0.62, 1.2, pkGrain.x));
    float shade = smoothstep(-0.02, 0.2, vPlace.x) * smoothstep(0.14, 0.34, vPlace.z) * 0.3;
    colour = pkScreen(colour, colour * 0.36, shade, vec2(vAlong, vSide * vHalf), 0.021);
  }
  if (alpha < 0.01) discard;
  pkFinish(colour, alpha);
}`;

export interface NetInks { paper: string; ink: string; rope: string; rim: string; chain: boolean }
export interface NetMaterial {
  readonly material: Material;
  ink(inks: NetInks): void;
  /** The picture in pixels, right before it is drawn. */
  size(width: number, height: number): void;
  dispose(): void;
}

export function netMaterial(shade: PaperShade | undefined): NetMaterial {
  if (!shade) { const plain = new MeshBasicMaterial(); return { material: plain, ink: () => undefined, size: () => undefined, dispose: () => plain.dispose() }; }
  const colours = { uPaper: { value: new Vector3() }, uInk: { value: new Vector3() }, uRope: { value: new Vector3() }, uSpot: { value: new Vector3() }, uChain: { value: 0 }, uTall: { value: 1688 } };
  const material = new ShaderMaterial({ uniforms: { ...shade.uniforms, ...colours }, vertexShader: VERTEX, fragmentShader: `${shade.glsl}\n${FRAGMENT}`, side: DoubleSide, transparent: true, depthWrite: false });
  return {
    material,
    ink(inks) {
      printColour(inks.paper, colours.uPaper.value);
      printColour(inks.ink, colours.uInk.value);
      printColour(inks.rope, colours.uRope.value);
      printColour(inks.rim, colours.uSpot.value);
      colours.uChain.value = inks.chain ? 1 : 0;
    },
    size(_width, height) { colours.uTall.value = height; },
    dispose: () => material.dispose(),
  };
}
