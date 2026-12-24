import { DoubleSide, ShaderMaterial, Vector2, Vector3, Vector4, type IUniform } from "three";
import type { Palette } from "../../contract";
import { follow, leafShader, type Leaf } from "../book/leaf";
import { rgb } from "../print/colour";
import { RIPPED } from "../print/ripped";
import type { Shade } from "../print/shade";
import { STUFF } from "./pen";

/** The wave through a chain of hands, drawing by drawing: how high each hand is, and how many drawings later the next one goes up. */
export const WAVE = [0, 0.6, 1, 0.5, 0] as const;
export const DELAY = 2;
const waveCode = `float waveAt(float drawing) { return ${WAVE.map((high, i) => `drawing < ${i}.5 ? ${high.toFixed(2)} : `).join("")}0.0; }`;

/** `flat`: printed onto a sheet from straight above, without a page to bend with and without light. */
const VERTEX = (flat: boolean): string => /* glsl */ `
attribute vec4 paint;
attribute vec4 stuff;
attribute vec4 ride;
uniform vec4 uAir;  // stage time held in twelfths, drawings since a wave began, how wild loose paper is, height of the whole sheet
uniform vec2 uNear; // how much closer to the camera everything counts, and by how much more with its height
varying vec4 vPaint;
varying vec4 vStuff;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
${flat ? "" : leafShader()}
${waveCode}
void main() {
  vPaint = paint;
  vStuff = stuff;
  vec3 q = position;
  vec3 n = vec3(0.0, 1.0, 0.0);
  q.y += uAir.w;
  if (ride.x > 1.5) q.z -= ride.z * waveAt(uAir.y - ride.y * ${DELAY.toFixed(1)});
  else if (ride.x > 0.5) q.y += ride.y * ride.y * ride.z * (1.0 + uAir.z * sin(uAir.x * 2.1 + ride.w));
  vAt = q.xz;
  vec4 placed = modelMatrix * vec4(${flat ? "q" : "onLeaf(q, n)"}, 1.0);
  vWorld = placed.xyz;
  vFace = mat3(modelMatrix) * n;
  vec4 seen = viewMatrix * placed;
  gl_Position = projectionMatrix * seen;
  /* Large flat shapes and small ones are cut into different triangles, so on a bent page they cannot lie exactly on each other. */
  float near = (uNear.x + position.y * uNear.y) * smoothstep(0.1, 0.5, dot(normalize(vFace), normalize(cameraPosition - vWorld)));
  if (near > 0.0) { vec4 nearer = projectionMatrix * (seen + vec4(0.0, 0.0, near, 0.0)); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
}`;

const FRAGMENT = (shade: string, flat: boolean): string => /* glsl */ `
${shade}
uniform vec3 uCream;
uniform vec3 uNews;
varying vec4 vPaint;
varying vec4 vStuff;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
${RIPPED}
void main() {
  if (!gl_FrontFacing) discard;
  int stuff = int(vStuff.x + 0.5);
  pkTouch(vAt + float(stuff) * 0.73);
  float far = vStuff.y;
  float row = floor(vStuff.w), width = fract(vStuff.w);
  if (width > 0.0) far += wander(vStuff.z, row);
  if (width > 0.0 && far < -0.16) discard;
  vec3 tone;
  float alpha = 1.0, light = 1.0;
  if (stuff == ${STUFF.shadow}) {
    float dots = pkScreen(vec3(0.0), vec3(1.0), vPaint.a * (width > 0.0 ? smoothstep(-0.02, 0.10, far) : 1.0), vAt, 0.085).r;
    ${flat ? "gl_FragColor = vec4(pkInkBlack, dots * dots);" : "pkFinish(pkInkBlack, dots * dots);"}
    return;
  }
  if (stuff == ${STUFF.veil}) {
    ${flat ? "gl_FragColor = vec4(pkInkBlack, vPaint.a);" : "pkFinish(pkInkBlack, vPaint.a);"}
    return;
  }
  if (stuff == ${STUFF.tape}) {
    float crepe = texture2D(pkStock, vec2(vStuff.z * 1.4, vAt.y * 0.12 + vAt.x * 0.05)).r - 0.5;
    float ridge = texture2D(pkStock, vec2(vStuff.z * 0.21, 0.4)).a - 0.5;
    tone = vPaint.rgb * (1.0 + crepe * 0.22 + ridge * 0.24);
    alpha = 0.80 + ridge * 0.2;
  } else if (stuff == ${STUFF.chalk} || stuff == ${STUFF.ink}) {
    /* Drawn by hand: thin where the paper is high. */
    tone = vPaint.rgb * (1.0 + pkGrain.x * 0.12);
    alpha = 1.0 - (stuff == ${STUFF.chalk} ? 0.75 : 0.5) * smoothstep(0.45, 1.05, pkGrain.x + pkGrain.y * 0.8);
  } else if (stuff == ${STUFF.black}) {
    tone = pkBlack(0.9);
  } else {
    vec3 stock = stuff == ${STUFF.news} ? uNews : stuff == ${STUFF.kraft} ? vec3(0.76, 0.62, 0.43) : uCream;
    tone = pkInk(pkPaper(stock, 0.8), vPaint.rgb, 1.0);
    if (stuff == ${STUFF.tracing}) { tone = mix(tone, vec3(0.93, 0.93, 0.90), 0.45) * (1.0 + pkGrain.z * 0.12); alpha = 0.62; }
  }
  if (vPaint.a > 0.0) tone = pkScreen(tone, pkInkBlack, vPaint.a, vAt, 0.10);
  if (width > 0.0 && far < width + 0.34) { vec4 torn = ripped(tone, far, vAt, width, 1.0); tone = torn.rgb; alpha *= torn.a; }
  if (alpha < 0.01) discard;
  ${flat ? "gl_FragColor = vec4(clamp(tone, 0.0, 1.0), alpha);" : `vec3 n = normalize(vFace);
  tone *= 1.0 + (dot(n, pkToLight) - pkToLight.y) * (stuff == ${STUFF.black} ? 2.6 : 0.62);
  tone = pkShade(tone, pkLight(vWorld, n), vAt);
  pkFinish(tone, alpha);`}
}`;

export interface PenInk {
  readonly material: ShaderMaterial;
  /** x: stage time held in twelfths. y: drawings since a wave began. z: how wild loose paper is. w: height above the page. */
  readonly air: Vector4;
  follow(page: Pick<Leaf, "uniforms">): void;
  /** Paper colours of the spread. */
  stock(palette: Palette): void;
  dispose(): void;
}

/** The print for everything drawn with the pen. */
export function penInk(shade: Shade, { flat = false, near = [0, 0] }: { flat?: boolean; near?: readonly [number, number] } = {}): PenInk {
  const air = new Vector4(0, 0, 1, 0);
  const uniforms: { [name: string]: IUniform } = { ...shade.uniforms, uAir: { value: air }, uNear: { value: new Vector2(...near) }, uCream: { value: new Vector3(1, 1, 1) }, uNews: { value: new Vector3(1, 1, 1) } };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX(flat), fragmentShader: FRAGMENT(shade.glsl, flat), transparent: true, side: DoubleSide, depthTest: !flat, depthWrite: !flat });
  return {
    material, air,
    follow: (page) => follow(uniforms, page),
    stock(palette) { (uniforms.uCream?.value as Vector3).set(...rgb(palette.cream)); (uniforms.uNews?.value as Vector3).set(...rgb(palette.news)); },
    dispose: () => material.dispose(),
  };
}
