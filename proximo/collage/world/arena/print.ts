import { DoubleSide, ShaderMaterial } from "three";
import { leafShader } from "../book/leaf";
import { SPINE_Z } from "../layout";
import type { Shade } from "../print/shade";

const varyings = /* glsl */ `
varying vec2 vSheet;
varying vec3 vPoint;
varying vec3 vNormal;
varying vec4 vInk;
`;

const vertex = (wall: boolean): string => /* glsl */ `
${varyings}
${leafShader(wall ? "Wall" : "Floor")}
attribute vec4 tint;
attribute vec4 fold;  // normal in plan, delay, loose end
attribute float layer;
uniform float uRise;
uniform float uHeat;
uniform float uTime;
void main() {
  vec3 p = position;
  vSheet = vec2(dot(p.xz, vec2(fold.y,-fold.x)),p.y);
  vInk = tint;
  p.x += fold.w * uHeat * sin(5.7*uTime + 0.53*p.x);
  ${wall ? `
    vec3 n = vec3(0.,-1.,0.);
    vec3 q = onLeafWall(vec3(p.x, -p.z, p.y + (${SPINE_Z.toFixed(3)})),n);
  ` : `
    float angle = 1.5707963 * max(0.,(uRise-fold.z)/(1.-fold.z));
    vec2 base = p.xz + p.y*cos(angle)*fold.xy;
    vec3 n = vec3(fold.x*sin(angle),-cos(angle),fold.y*sin(angle));
    vec3 q = onLeafFloor(vec3(base.x,0.013+p.y*sin(angle),base.y),n);
  `}
  vec4 placed = modelMatrix * vec4(q,1.);
  vNormal = mat3(modelMatrix)*n;
  vPoint = placed.xyz;
  gl_Position = projectionMatrix * viewMatrix * placed;
  // Successive strokes are printed in order, even on an almost edge-on card.
  gl_Position.z -= layer * 0.00000024 * gl_Position.w;
}`;

export function arenaInk(shade: Shade, wall: boolean): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...shade.uniforms, uRise: { value: 1 }, uHeat: { value: 0 }, uTime: { value: 0 } },
    vertexShader: vertex(wall),
    fragmentShader: /* glsl */ `
${shade.glsl}
${varyings}
void main() {
  vec2 at = vSheet;
  pkTouch(at*0.67);
  vec3 black = pkBlack(0.84);
  vec3 stock = pkPaper(vec3(.80,.76,.68),.84);
  vec3 tint = pkInk(stock,vInk.rgb,1.);
  float density = vInk.a + 0.13*(pkGrain.w-.5) + 0.06*pkGrain.x;
  vec3 tone = pkScreen(tint,black*.58,density,at,.083);
  if (vInk.a < 0.) tone = black;
  tone = pkShade(tone,pkLight(vPoint,normalize(vNormal)),at);
  pkFinish(tone,1.);
}`,
  });
}
