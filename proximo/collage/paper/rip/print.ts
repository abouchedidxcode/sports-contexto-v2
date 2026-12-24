import { PK } from "../press/pk";

export const MOST_CRACKS = 16;

export const RIP_VERTEX = /* glsl */ `
attribute vec2 flatAt;
attribute vec4 crack; // distance to the left crack, way along it, the same for the right one
attribute vec2 lips;  // numbers of the two cracks, -1 for none
uniform vec4 uCracks[${MOST_CRACKS}]; // how far it has run, its key, fibre on its left side, fibre on its right side
uniform float uCover;
varying vec2 vFlat;
varying vec2 vUv;
varying vec4 vCrack;
varying vec2 vFront;
varying vec2 vKey;
varying vec2 vWide;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vFlat = flatAt;
  vUv = uv;
  vCrack = crack;
  vec4 left = lips.x < 0.0 ? vec4(-9.0, 0.0, 0.0, 0.0) : uCracks[int(lips.x + 0.5)];
  vec4 right = lips.y < 0.0 ? vec4(-9.0, 0.0, 0.0, 0.0) : uCracks[int(lips.y + 0.5)];
  vFront = vec2(left.x, right.x);
  vKey = vec2(left.y, right.y);
  vWide = vec2(left.w, right.z);
  vec4 world = modelMatrix * vec4(position.xy, position.z + uCover, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

export const RIP_FRAGMENT = /* glsl */ `
${PK}
uniform sampler2D uMask;
uniform vec4 uLook;  // has a mask, is black paper, how far cracks wander, crease
uniform vec2 uSeed;
uniform vec3 uSheet;
uniform vec3 uBack;
varying vec2 vFlat;
varying vec2 vUv;
varying vec4 vCrack;
varying vec2 vFront;
varying vec2 vKey;
varying vec2 vWide;
varying vec3 vWorld;
varying vec3 vNormalW;

/* x: distance from the lip of one crack, positive on this strip. y: width of its fibre. Both neighbours work out the same wandering line. */
vec2 lip(vec2 at, float key, float side, float wide, float front) {
  float slow = texture2D(pkStock, vec2(at.y * 0.19 + key, key * 5.3)).a - 0.5;
  float fast = texture2D(pkStock, vec2(at.y * 0.83 + key * 2.0, key * 3.1)).a - 0.5;
  float swing = (slow * 1.0 + fast * 0.24) * uLook.z * smoothstep(-0.02, 0.3, at.y);
  float open = smoothstep(front, front - 0.16, at.y);
  return vec2(at.x - side * swing + (1.0 - open) * 0.6, max(wide * mix(0.3, 1.0, open), 0.004));
}

void main() {
  float front = gl_FrontFacing ? 1.0 : 0.0;
  vec3 n = normalize(vNormalW) * (front * 2.0 - 1.0);
  vec2 at = vFlat + uSeed;
  pkTouch(at);
  vec2 a = lip(vCrack.xy, vKey.x, 1.0, vWide.x, vFront.x);
  vec2 b = lip(vCrack.zw, vKey.y, -1.0, vWide.y, vFront.y);
  vec2 edge = a.x < b.x ? a : b;

  vec3 sheet = uLook.y > 0.5 ? pkBlack(1.0) : pkPaper(uSheet, uLook.w);
  /* The back of the page: grey paper with columns of type too small to read, and the black of the front shining through. */
  vec3 back = pkPaper(uBack, 0.9) * mix(1.0, 0.86, uLook.y);
  vec2 page = vec2(at.x * 0.93 + at.y * 0.12, at.y * 0.99 - at.x * 0.12);
  float row = page.y / 0.030;
  float column = fract(page.x / 0.62);
  float words = texture2D(pkStock, vec2(page.x * 1.9 + floor(row) * 0.37, floor(row) * 0.113)).a;
  float type = smoothstep(0.30, 0.42, abs(fract(row) - 0.5)) ;
  type = (1.0 - type) * smoothstep(0.30, 0.40, words) * step(0.06, column) * step(column, 0.94);
  float small = smoothstep(0.55, 0.2, fwidth(row));
  back = mix(back, back * 0.42, mix(0.34, type, small) * 0.5);

  vec3 tone = mix(back, sheet, front);
  vec4 torn = pkTorn(tone, edge.x + edge.y * 0.45, at, edge.y);
  float alpha = torn.a;
  tone = torn.rgb;
  if (uLook.x > 0.5) alpha *= smoothstep(0.35, 0.65, texture2D(uMask, vUv).a);

  float shadow = pkCast(vWorld, 0.09).x;
  tone = pkScreen(tone * (1.0 - 0.13 * shadow), tone * 0.2 + vec3(0.022, 0.014, 0.012), shadow * 0.66, at, 0.036);
  tone *= mix(0.46, 1.0, pkFacing(n)) * (1.0 + (dot(n, pkToLight) - 0.43) * 0.22);
  if (alpha < 0.02) discard;
  pkFinish(tone, alpha);
}`;
