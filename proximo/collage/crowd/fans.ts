import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, type IUniform } from "three";
import { FOLD } from "./fold";
import type { Seats } from "./seats";

/** First version of the people: plain cut-outs worked out in the shader. The drawn ones replace this file. */

const VERTEX = /* glsl */ `
attribute vec4 feet;  // x, y, z, beat
attribute vec4 stand; // toward the court x and z, turn, depth in the stands
attribute vec4 look;  // cloth, hair, size, seed
attribute vec4 act;   // hop, arms, lean, tilt
varying vec2 vAt;
varying vec4 vLook;
varying float vArms;
varying float vDeep;
${FOLD}
void main() {
  vAt = vec2(position.x * 0.62, position.y * 2.2);
  vLook = look;
  vArms = act.y;
  vDeep = stand.w;
  vec2 q = vAt * look.z;
  float c = cos(act.w), s = sin(act.w);
  q = vec2(q.x * c + q.y * s, q.y * c - q.x * s);
  q.y += act.x;
  float angle = rowAngle(feet.w) - act.z * 0.14;
  vec3 p = feet.xyz + vec3(cos(stand.z), 0.0, -sin(stand.z)) * q.x + vec3(stand.x * cos(angle), sin(angle), stand.y * cos(angle)) * q.y;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSpot1;
uniform vec3 uSpot2;
uniform vec3 uCream;
uniform vec3 uNews;
uniform vec3 uInk;
uniform vec3 uNight;
varying vec2 vAt;
varying vec4 vLook;
varying float vArms;
varying float vDeep;
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float ellipse(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
float rounded(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float limb(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
void main() {
  vec2 p = vAt;
  float head = ellipse(p - vec2(0.0, 1.13), vec2(0.17, 0.215));
  float bigness = mod(vLook.y, 3.0);
  float hair = max(ellipse(p - vec2(0.0, 1.18 + bigness * 0.015), vec2(0.195, 0.22) + bigness * 0.035), -ellipse(p - vec2(0.0, 1.09), vec2(0.15, 0.2)));
  float neck = rounded(p - vec2(0.0, 0.9), vec2(0.075, 0.12), 0.03);
  float body = rounded(p - vec2(0.0, 0.42), vec2(0.28, 0.44), 0.16);
  vec2 side = vec2(abs(p.x), p.y);
  vec2 elbow = mix(vec2(0.36, 0.42), vec2(0.45, 0.94), vArms);
  vec2 hand = mix(vec2(0.1, 0.44), vec2(0.36, 1.5), vArms);
  float arms = min(limb(side, vec2(0.23, 0.72), elbow, 0.09), limb(side, elbow, hand, 0.07));
  float fist = length(side - hand) - 0.095;
  float whole = min(min(min(head, hair), min(body, arms)), min(fist, neck));
  float pixel = fwidth(whole) + 1e-4;
  float cut = 1.0 - smoothstep(-pixel, pixel, whole - 0.045);
  if (cut < 0.02) discard;
  vec3 skin = mix(uCream, uNews, fract(vLook.w * 7.0)) * mix(1.0, 0.62, fract(vLook.w * 13.0));
  vec3 cloth = vLook.x < 0.5 ? uSpot1 : vLook.x < 1.5 ? uSpot2 : mix(uCream, uNews, 0.5);
  vec3 tone = uCream;
  tone = mix(tone, cloth, step(body, 0.0));
  tone = mix(tone, skin, step(min(neck, head), 0.0));
  tone = mix(tone, vLook.y < 4.0 ? uInk : uNews, step(hair, 0.0));
  tone = mix(tone, cloth, step(arms, 0.0));
  tone = mix(tone, skin, step(fist, 0.0));
  float line = min(min(abs(head), abs(body)), min(abs(arms), abs(fist)));
  tone = mix(uInk, tone, smoothstep(0.006, 0.006 + pixel * 1.5, line) + step(0.03, whole));
  tone = mix(tone, uNight * 1.3, 0.12 + vDeep * 0.62);
  if (!gl_FrontFacing) tone = uNews * 0.8;
  gl_FragColor = vec4(toLight(clamp(tone, 0.0, 1.0)), cut);
  #include <colorspace_fragment>
}`;

export interface Fans {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Hop, arms, lean and tilt of everybody, four numbers each. Call `show` after changing it. */
  readonly act: Float32Array;
  seat(seats: Seats): void;
  show(): void;
  dispose(): void;
}

const MOST = 900;

export function createFans(uniforms: Record<string, IUniform>, random: () => number): Fans {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const four = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const [feet, stand, look, act] = [four(), four(), four(), four()];
  for (let i = 0; i < MOST; i++) look.setXYZW(i, Math.floor(random() * 3), Math.floor(random() * 5), 0.94 + random() * 0.16, random());
  act.setUsage(DynamicDrawUsage);
  geometry.setAttribute("feet", feet);
  geometry.setAttribute("stand", stand);
  geometry.setAttribute("look", look);
  geometry.setAttribute("act", act);
  geometry.instanceCount = 0;
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, side: 2 });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh, act: act.array as Float32Array,
    seat(seats) {
      const count = Math.min(seats.count, MOST);
      const skipped = (seats.count - count) * 4;
      feet.array.set(seats.feet.subarray(skipped));
      stand.array.set(seats.stand.subarray(skipped));
      feet.needsUpdate = true;
      stand.needsUpdate = true;
      geometry.instanceCount = count;
    },
    show() { act.needsUpdate = true; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
