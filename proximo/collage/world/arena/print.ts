import { DoubleSide, ShaderMaterial } from "three";
import { FOLD } from "../../crowd/fold";
import { leafShader } from "../book/leaf";
import { SPINE_Z } from "../layout";
import type { Shade } from "../print/shade";

const varyings = /* glsl */ `
varying vec2 vSheet;
varying vec3 vStage;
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
attribute vec3 narrow;
attribute vec3 pivot;
uniform float uPortrait;
${FOLD}
uniform float uHeat;
uniform float uTime;
void main() {
  vec3 p = position;
  vSheet = vec2(dot(p.xz, vec2(fold.y,-fold.x)),p.y);
  vInk = tint;
  if (pivot.z > .5) {
    float turn = -1.12*uTime;
    p.xy = pivot.xy + mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*(p.xy-pivot.xy);
  }
  // Some props change sides to clear the portrait clock. Never slide through the hoop.
  float reframe = narrow.z < 0. ? step(.68,uPortrait) : uPortrait;
  p.xy = mix(p.xy, p.xy*abs(narrow.z)+narrow.xy, reframe);
  p.y = max(0.,p.y);
  vStage = vec3(p.xy,pivot.z);
  float phase = 1.14*uTime+.53*p.x;
  p.x += abs(fold.w)*(.55*sin(phase) + uHeat*sin(5.*phase));
  if (fold.w<0.) p.y += abs(fold.w)*cos(.81*uTime+2.2*p.x+p.y);
  ${wall ? `
    vec3 n = vec3(0.,-1.,0.);
    vec3 q = onLeafWall(vec3(p.x, -p.z, p.y + (${SPINE_Z.toFixed(3)})),n);
  ` : `
    float angle = rowAngle(fold.z);
    vec2 base = p.xz + p.y*cos(angle)*fold.xy;
    vec3 n = vec3(fold.x*sin(angle),-cos(angle),fold.y*sin(angle));
    vec3 q = onLeafFloor(vec3(base.x,0.013+p.y*sin(angle),base.y),n);
  `}
  vec4 placed = modelMatrix * vec4(q,1.);
  vNormal = mat3(modelMatrix)*n;
  vPoint = placed.xyz;
  gl_Position = projectionMatrix * viewMatrix * placed;
  // Successive strokes are printed in order, even on an almost edge-on card.
  ${wall ? "" : "gl_Position.z -= layer * 0.00000024 * gl_Position.w;"}
}`;

export function arenaInk(shade: Shade, wall: boolean): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    // Different cuts describe the same curved sheet with different triangles.
    // On the wall only, print back to front without testing each stroke against its own backing.
    depthWrite: !wall,
    uniforms: { ...shade.uniforms, uPortrait: { value: 0 }, uRise: { value: 1 }, uHeat: { value: 0 }, uTime: { value: 0 } },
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
  vec3 tone = pkScreen(tint,black*.58,density,at,.077);
  // Dry brush marks and worn register along an old diagonal fold.
  float tooth = texture2D(pkStock,at*.087+vec2(.34,.17)).a;
  float crease = abs(fract((at.x+.23*at.y+.29*tooth+.047*pkGrain.w)*.13)-.5);
  float scuff = (1.-smoothstep(.0002,.0035,crease))*smoothstep(.19,.78,pkGrain.w);
  tone = mix(tone,stock,scuff*.65);
  tone *= .91 + .15*pkGrain.x + .13*tooth;
  if (vInk.a < 0.) tone = black;
  // Leave the binding and the space behind the backboard in uninterrupted black.
  if (vStage.z < -.5) {
    float dim = .63*(1.-smoothstep(.4,2.7,abs(vStage.x)));
    tone = pkScreen(tone,black,dim,at,.071);
  } else if (abs(vStage.x)<2. && vStage.y<6.5) tone = black;
  tone = pkShade(tone,pkLight(vPoint,normalize(vNormal)),at);
  pkFinish(tone,1.);
}`,
  });
}
