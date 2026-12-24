import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import type { IUniform } from "three";
import type { BurstKind } from "../../contract/paper";
import type { StageClock } from "../../contract/engine";
import type { SharedInk } from "../press/material";
import { printColour } from "../press/material";
import type { Random } from "../seed";

const VERTEX = /* glsl */ `
attribute vec4 birth;  // where, when
attribute vec4 throwV; // speed, size
attribute vec4 paint;  // colour, seed
attribute vec4 fall;   // gravity, drag, life, floor time
uniform float uNow;
varying vec3 vTone;
varying vec2 vAt;
varying float vShape;
varying float vShade;
uniform vec3 pkToLight;
mat3 spin(vec3 axis, float a) { float c = cos(a), s = sin(a); vec3 t = (1.0 - c) * axis; return mat3(t.x * axis.x + c, t.x * axis.y + s * axis.z, t.x * axis.z - s * axis.y, t.x * axis.y - s * axis.z, t.y * axis.y + c, t.y * axis.z + s * axis.x, t.x * axis.z + s * axis.y, t.y * axis.z - s * axis.x, t.z * axis.z + c); }
void main() {
  float age = uNow - birth.w;
  float life = fall.z;
  float t = clamp(age, 0.0, fall.w);
  float k = fall.y;
  float slow = (1.0 - exp(-k * t)) / k;
  vec3 drop = vec3(0.0, -fall.x / k, 0.0);
  vec3 at = birth.xyz + drop * t + (throwV.xyz - drop) * slow;
  float seed = paint.w * 6.2831853;
  float loose = smoothstep(0.1, 0.6, t) * step(t, fall.w - 0.001);
  at.xz += vec2(sin(t * 5.0 + seed), cos(t * 4.1 + seed * 2.0)) * 0.05 * smoothstep(0.1, 0.8, t);
  vec3 axis = normalize(vec3(sin(seed), 0.35, cos(seed)));
  mat3 turn = spin(axis, seed + t * (4.0 + 6.0 * fract(paint.w * 7.3)));
  if (loose < 0.5 && t > 0.2) turn = mat3(1.0, 0.0, 0.0, 0.0, 0.02, 1.0, 0.0, -1.0, 0.02);
  float grow = step(0.0, age) * (1.0 - smoothstep(life - 0.25, life, age));
  vec3 n = turn * vec3(0.0, 0.0, 1.0);
  vShade = mix(0.62, 1.0, smoothstep(0.0, 0.5, abs(dot(n, pkToLight))));
  vTone = paint.rgb;
  vAt = position.xy * 2.0;
  vShape = paint.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(at + turn * position * throwV.w * grow, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vTone;
varying vec2 vAt;
varying float vShade;
uniform float uRound;
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  if (uRound > 0.5 && dot(vAt, vAt) > 1.0) discard;
  gl_FragColor = vec4(toLight(vTone * vShade), 1.0);
  #include <colorspace_fragment>
}`;

interface Kind { capacity: number; size: readonly [number, number]; gravity: number; drag: number; life: readonly [number, number]; round: boolean; shape: readonly [number, number] }
const KINDS: Record<BurstKind, Kind> = {
  dust: { capacity: 160, size: [0.03, 0.07], gravity: 1.2, drag: 5, life: [0.35, 0.8], round: true, shape: [1, 1] },
  scraps: { capacity: 160, size: [0.08, 0.2], gravity: 6, drag: 2.6, life: [1.4, 2.6], round: false, shape: [1, 0.7] },
  confetti: { capacity: 420, size: [0.07, 0.13], gravity: 4.4, drag: 2.4, life: [2.2, 4.2], round: false, shape: [1, 0.6] },
  dots: { capacity: 200, size: [0.05, 0.15], gravity: 0.6, drag: 4.5, life: [0.4, 0.9], round: true, shape: [1, 1] },
};

export interface Flock { readonly mesh: Mesh; throwUp(at: Vector3, options: { count?: number; power?: number; tints?: readonly string[]; up?: number; spread?: number }, seconds: number): void; update(clock: StageClock): void; dispose(): void }

/** One pool of flying paper of one kind. All motion is worked out in the vertex shader from the stage clock. */
export function createFlock(kind: BurstKind, shared: SharedInk, random: Random, share: number): Flock {
  const recipe = KINDS[kind];
  const capacity = Math.max(8, Math.round(recipe.capacity * share));
  const quad = new PlaneGeometry(recipe.shape[0], recipe.shape[1]);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  const make = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const birth = make();
  const throwV = make();
  const paint = make();
  const fall = make();
  for (let i = 0; i < capacity; i++) { birth.setW(i, -1e6); fall.setXYZW(i, 1, 1, 0.001, 0); }
  geometry.setAttribute("birth", birth);
  geometry.setAttribute("throwV", throwV);
  geometry.setAttribute("paint", paint);
  geometry.setAttribute("fall", fall);
  geometry.instanceCount = capacity;
  const now = { value: 0 };
  const material = new ShaderMaterial({ uniforms: { uNow: now, pkToLight: shared.pkToLight as IUniform, uRound: { value: recipe.round ? 1 : 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let next = 0;
  let last = -1;
  const tone = new Vector3();
  const colour = new Color();
  return {
    mesh,
    throwUp(at, { count = 24, power = 1, tints = ["#f4e9d0"], up = 1, spread = 1 }, seconds) {
      now.value = seconds;
      for (let i = 0; i < Math.min(count, capacity); i++) {
        const slot = next;
        next = (next + 1) % capacity;
        const angle = random() * Math.PI * 2;
        const out = Math.sqrt(random()) * 3.4 * power * spread;
        const rise = (0.6 + random() * 2.8) * power * up * 1.6;
        const life = recipe.life[0] + random() * (recipe.life[1] - recipe.life[0]);
        birth.setXYZW(slot, at.x, at.y, at.z, now.value);
        throwV.setXYZW(slot, Math.cos(angle) * out, rise, Math.sin(angle) * out, recipe.size[0] + random() * (recipe.size[1] - recipe.size[0]));
        printColour(tints[Math.floor(random() * tints.length)] ?? "#f4e9d0", tone);
        paint.setXYZW(slot, tone.x, tone.y, tone.z, random());
        fall.setXYZW(slot, recipe.gravity, recipe.drag, life, landing(at.y, rise, recipe.gravity, recipe.drag, life));
        last = Math.max(last, now.value + life);
      }
      for (const attribute of [birth, throwV, paint, fall]) attribute.needsUpdate = true;
      mesh.visible = true;
    },
    update(clock) { now.value = clock.now; if (mesh.visible && clock.now > last) mesh.visible = false; },
    dispose() { quad.dispose(); geometry.dispose(); material.dispose(); mesh.removeFromParent(); void colour; },
  };
}

/** Stage seconds until a scrap thrown from this height reaches the floor, or its whole life if it never does. */
function landing(from: number, rise: number, gravity: number, drag: number, life: number): number {
  const heightAt = (t: number): number => from - (gravity / drag) * t + ((rise + gravity / drag) * (1 - Math.exp(-drag * t))) / drag;
  if (from <= 0.02 || heightAt(life) > 0.01) return life;
  let low = 0;
  let high = life;
  for (let i = 0; i < 14; i++) { const middle = (low + high) / 2; if (heightAt(middle) > 0.01) low = middle; else high = middle; }
  return low;
}
