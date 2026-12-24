import { LinearFilter, LinearMipmapLinearFilter, NoBlending, NoColorSpace, RedFormat, RepeatWrapping, ShaderMaterial, WebGLRenderTarget } from "three";
import type { Texture, WebGLRenderer } from "three";
import { bake, SCREEN_VERTEX } from "./bake";

/** Side of the tile in world units and in dots. One fibre is a few millimetres of real paper, some centimetres on the court. */
export const TILE = 2.4;
const DOTS = 512;

const NOISE = /* glsl */ `
varying vec2 vAt;
const float PI = 3.14159265;

vec4 pick(ivec2 cell, int period, int salt) {
  uvec3 v = uvec3(uint((cell.x % period + period) % period), uint((cell.y % period + period) % period), uint(salt));
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec4(vec3(v & 0xffffu) / 65535.0, float((v.x >> 16u) & 0xffffu) / 65535.0);
}

float soft(vec2 at, int cells, int salt) {
  vec2 p = at * float(cells);
  ivec2 c = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(pick(c, cells, salt).x, pick(c + ivec2(1, 0), cells, salt).x, f.x), mix(pick(c + ivec2(0, 1), cells, salt).x, pick(c + ivec2(1, 1), cells, salt).x, f.x), f.y);
}
float cloud(vec2 at, int cells, int salt) {
  return soft(at, cells, salt) * 0.5 + soft(at, cells * 2, salt + 1) * 0.27 + soft(at, cells * 4, salt + 2) * 0.15 + soft(at, cells * 8, salt + 3) * 0.08;
}

/* Hair-thin curved threads, one to a cell. Returns light minus dark. */
float threads(vec2 at, int cells, float size, float wide, int salt) {
  vec2 p = at * float(cells);
  ivec2 home = ivec2(floor(p));
  float sum = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 cell = home + ivec2(i, j);
    vec4 a = pick(cell, cells, salt);
    vec4 b = pick(cell, cells, salt + 57);
    float turn = (a.z - 0.5) * PI * 1.25;
    vec2 d = vec2(cos(turn), sin(turn));
    vec2 q = p - vec2(cell) - a.xy;
    float s = dot(q, d);
    float reach = size * (0.35 + 0.65 * b.x);
    float t = dot(q, vec2(-d.y, d.x)) + (a.w - 0.5) * 1.5 * (s * s - reach * reach * 0.4);
    float body = smoothstep(wide, wide * 0.25, abs(t)) * smoothstep(reach, reach * 0.6, abs(s));
    sum += body * (b.y > 0.42 ? 0.45 + b.z * 0.55 : -0.35 - b.z * 0.65);
  }
  return sum;
}`;

/**
 * Paper, drawn from nothing: every channel repeats without a seam.
 * red: fibres and tooth around 0.5. green: wear, 0 none to 1 rubbed white. blue: creases lit from the upper left, around 0.5. alpha: soft clumps.
 */
const FRAGMENT = /* glsl */ `
${NOISE}
/*
 * Paper that was folded and smoothed out again. Next to every fold one side leans to the light and the other away from it, and a little
 * further off the sheet lies flat again. cells folds are tried, reach is their length and wide the zone that still leans, in tiles.
 */
float folds(vec2 at, int count, float reach, float wide, int salt) {
  vec2 sun = normalize(vec2(-0.55, 0.84));
  float sum = 0.0;
  for (int k = 0; k < count; k++) {
    vec4 a = pick(ivec2(k, 3), 64, salt);
    vec4 b = pick(ivec2(k, 9), 64, salt + 1);
    float turn = a.z * PI * 2.0;
    vec2 d = vec2(cos(turn), sin(turn));
    vec2 off = fract(at - a.xy + 0.5) - 0.5;
    float along = dot(off, d) / (reach * (0.4 + 0.6 * b.x));
    float away = dot(off, vec2(-d.y, d.x)) + (soft(at, 9, salt + 2) - 0.5) * 0.02 + (b.w - 0.5) * along * along * 0.05;
    float fade = max(1.0 - along * along, 0.0);
    float lean = clamp(away * 460.0, -1.0, 1.0) * exp(-abs(away) / (wide * (0.35 + 0.65 * b.y)));
    sum += lean * fade * dot(vec2(-d.y, d.x), sun) * (0.35 + 0.65 * b.z);
  }
  return sum;
}
float creases(vec2 at) {
  return folds(at, 9, 0.46, 0.045, 11) + folds(at, 34, 0.16, 0.014, 15) * 0.55 + folds(at.yx, 40, 0.07, 0.007, 19) * 0.35;
}

float wear(vec2 at) {
  float dust = soft(at, 256, 21) * 0.6 + soft(at, 512, 22) * 0.4;
  float sway = (cloud(at, 6, 23) - 0.5) * 0.012;
  float broken = smoothstep(0.34, 0.7, cloud(at, 24, 24)) * (0.35 + 0.65 * dust);
  float fold = max(exp(-abs(at.x - 0.31 - sway) * 620.0), exp(-abs(at.y - 0.13 + sway) * 620.0)) * broken * 1.35;
  float scratch = max(0.0, threads(at, 5, 0.95, 0.011, 30)) * step(0.35, dust) + max(0.0, threads(at.yx, 9, 0.7, 0.012, 31)) * 0.6 * step(0.42, dust);
  float patches = smoothstep(0.66, 0.85, cloud(at, 7, 25));
  float scuff = patches * smoothstep(0.55, 0.8, dust);
  /* Flecks where the ink did not take: round, crooked, no two alike. */
  vec2 cell = at * 120.0;
  vec4 fleck = pick(ivec2(floor(cell)), 120, 26);
  vec2 off = (fract(cell) - 0.32 - 0.36 * fleck.zw) * vec2(1.0, 0.6 + 0.9 * fleck.y);
  float specks = step(0.972, fleck.x) * smoothstep(0.20 + 0.22 * fleck.y, 0.02, length(off)) * 0.7;
  return clamp(fold + scratch * 0.75 + scuff * 0.8 + specks, 0.0, 1.0);
}

void main() {
  float fibre = threads(vAt, 22, 0.98, 0.035, 1) * 0.5 + threads(vAt, 41, 0.95, 0.05, 2) * 0.55 + threads(vAt.yx, 67, 0.95, 0.075, 3) * 0.5 + threads(vAt, 104, 0.95, 0.12, 4) * 0.45;
  float tooth = (soft(vAt, 256, 5) - 0.5) * 0.7 + (pick(ivec2(floor(vAt * 512.0)), 512, 6).x - 0.5) * 0.5;
  float red = 0.5 + fibre * 0.24 + tooth * 0.42;
  float clump = cloud(vAt, 8, 50);
  gl_FragColor = vec4(clamp(red, 0.0, 1.0), wear(vAt), clamp(0.5 + creases(vAt) * 0.42, 0.0, 1.0), clamp((clump - 0.5) * 1.9 + 0.5, 0.0, 1.0));
}`;

/** Side of the tooth tile in dots. */
export const TEETH = 256;
/**
 * The tooth of all paper: ends of short fibres in the light, a dot or two wide, around 0.5. Most of its contrast sits in grains of one and two dots
 * and hardly any in larger ones, as measured on flat paper in the approved pictures, so nobody sees it repeat.
 */
const TEETH_FRAGMENT = /* glsl */ `
${NOISE}
void main() {
  /* Mostly sand, a few fibres: with more relief than this it turns into leather. */
  float sand = (pick(ivec2(floor(vAt * float(${TEETH}))), ${TEETH}, 71).x - 0.5) * 2.3 + (soft(vAt, ${TEETH / 2}, 74) - 0.5) * 0.9;
  float fibre = threads(vAt, 61, 0.8, 0.20, 72) * 0.20 + threads(vAt.yx, 83, 0.8, 0.24, 73) * 0.16;
  gl_FragColor = vec4(clamp(0.5 + (sand + fibre) * 0.27, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

export interface Stock { readonly texture: Texture; readonly teeth: Texture; restore(): void; dispose(): void }

export function createStock(renderer: WebGLRenderer): Stock {
  const target = new WebGLRenderTarget(DOTS, DOTS, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, colorSpace: NoColorSpace, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
  const teeth = new WebGLRenderTarget(TEETH, TEETH, { format: RedFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, colorSpace: NoColorSpace });
  const draw = (): void => {
    for (const [fragmentShader, into] of [[FRAGMENT, target], [TEETH_FRAGMENT, teeth]] as const) {
      const material = new ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending });
      bake(renderer, material, into);
      material.dispose();
    }
  };
  draw();
  return { texture: target.texture, teeth: teeth.texture, restore: draw, dispose: () => { target.dispose(); teeth.dispose(); } };
}
