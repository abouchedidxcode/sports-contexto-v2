import { PK } from "../press/pk";

/**
 * Where a piece of flying paper is. Position runs smoothly so the eye can follow it, but it turns, curls and flaps in held poses, twelve a
 * second like everybody else on the stage. `pkPlace` gives the world position of this corner and leaves the rest in the variables above it.
 */
export const FLIGHT = /* glsl */ `
attribute vec4 birth;  // where, when
attribute vec4 throwV; // speed, size
attribute vec4 paint;  // colour, seed
attribute vec4 fall;   // gravity, drag, life, seconds until it lies on the floor
uniform float uNow;
uniform float uPose;
uniform vec4 uShape;   // width, height, flat to the camera, share that glides instead of tumbling
vec3 pkFace;
float pkThere;
float pkChance(float k) { return fract(sin(paint.w * 91.7 + k * 37.31) * 4375.85); }
vec2 pkTurn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 pkPlace() {
  float age = uNow - birth.w;
  float held = max(uPose - birth.w, 0.0);
  float t = clamp(age, 0.0, fall.w);
  float h = clamp(held, 0.0, fall.w);
  float size = throwV.w;
  pkThere = step(-0.0001, age) * step(max(held, 0.0), fall.z);
  vec3 pull = vec3(0.0, -fall.x / fall.y, 0.0);
  vec3 at = birth.xyz + pull * t + (throwV.xyz - pull) * (1.0 - exp(-fall.y * t)) / fall.y;
  vec2 p = position.xy * uShape.xy * size;
  pkFace = vec3(0.0, 1.0, 0.0);
  if (uShape.z > 0.5) {
    /* Puffs and dots stand on the page. Puffs swell at once and are snipped away at the end. */
    float grow = (0.45 + 0.55 * (1.0 - exp(-10.0 * (held + 0.02)))) * (1.0 - smoothstep(fall.z - 0.3, fall.z, held));
    p = pkTurn(p, (pkChance(1.0) - 0.5) * 1.2 + (pkChance(2.0) - 0.5) * held * 2.4) * grow;
    at.y = max(at.y, size * 0.22);
    return at + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * p.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * p.y;
  }
  float settled = smoothstep(0.08, 0.7, h);
  float beat = mix(4.6, 8.0, pkChance(1.0));
  float phase = 6.2831853 * pkChance(2.0);
  bool glides = pkChance(3.0) < uShape.w;
  bool lies = held >= fall.w && fall.w < fall.z - 0.01;
  float swing = beat * h + phase;
  float tilt = glides ? mix(phase + 13.0 * h, 0.95 * cos(swing), settled) : phase + beat * 1.7 * h;
  float curl = (0.25 + 0.75 * pkChance(4.0)) * mix(0.9, 0.55 + 0.45 * sin(swing * 0.7), settled);
  float yaw = 6.2831853 * pkChance(5.0) + (pkChance(6.0) - 0.5) * 3.0 * h;
  vec2 way = vec2(cos(yaw), sin(yaw));
  if (glides) { float s = beat * t + phase; at.xz += vec2(-way.y, way.x) * 0.20 * sin(s) * settled; at.y += 0.05 * cos(2.0 * s) * settled; }
  if (lies) { tilt = (pkChance(7.0) - 0.5) * 0.16; curl *= 0.45; at.y = 0.014 + 0.03 * pkChance(8.0); }
  /* Curl along the length, then tip over, then turn on the spot. */
  float along = position.x * 2.0;
  vec3 local = vec3(p.x * (1.0 - 0.12 * curl * curl), curl * size * 0.30 * (along * along - (lies ? 0.0 : 0.35)), -p.y);
  vec3 n = normalize(vec3(-curl * 1.1 * along, 1.0, 0.0));
  local.yz = pkTurn(local.yz, tilt);
  n.yz = pkTurn(n.yz, tilt);
  local.xz = pkTurn(local.xz, yaw);
  n.xz = pkTurn(n.xz, yaw);
  pkFace = n;
  return at + local;
}`;

export const FLOCK_VERTEX = /* glsl */ `
${FLIGHT}
varying vec4 vTone;
varying vec2 vAt;
varying float vSize;
varying vec3 vNormalW;
void main() {
  vec3 world = pkPlace();
  vTone = paint;
  vAt = position.xy * 2.0;
  vSize = throwV.w;
  vNormalW = pkFace;
  gl_Position = pkThere > 0.5 ? projectionMatrix * viewMatrix * vec4(world, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

/** uKind: 0 puffs of dust, 1 ripped scraps, 2 confetti, 3 loose print dots. */
export const FLOCK_FRAGMENT = /* glsl */ `
${PK}
uniform float uKind;
uniform vec4 uShape;
varying vec4 vTone;
varying vec2 vAt;
varying float vSize;
varying vec3 vNormalW;
float chance(float k) { return fract(sin(vTone.w * 71.3 + k * 23.17) * 3571.31); }
void main() {
  vec2 room = 0.5 * uShape.xy * vSize;
  vec2 q = vAt * room;
  vec2 at = q + vec2(chance(1.0), chance(2.0)) * 30.0;
  pkTouch(at);
  float far;
  float alpha;
  vec3 tone;
  if (uKind > 2.5) {
    far = (1.0 - length(vAt)) * room.x;
    alpha = clamp(far / fwidth(far) + 0.5, 0.0, 1.0);
    tone = vTone.rgb;
  } else if (uKind < 0.5) {
    /* A puff of dust as a zine draws it: cut around, inked, with print dots on the side away from the light. */
    float angle = atan(vAt.y, vAt.x);
    float bumps = 5.0 + floor(chance(3.0) * 3.0);
    float edge = 0.74 + 0.22 * pow(abs(sin(angle * bumps * 0.5 + chance(4.0) * 6.28)), 0.7) + 0.04 * sin(angle * 2.0 + 1.0);
    far = (edge - length(vAt)) * room.x;
    float pixel = fwidth(length(vAt) * room.x);
    alpha = clamp(far / pixel + 0.5, 0.0, 1.0);
    float line = 0.008 + vSize * 0.022;
    float rim = 0.012 + vSize * 0.05;
    tone = pkPaper(vTone.rgb, 0.4);
    float shade = smoothstep(-0.35, 0.95, dot(vAt, vec2(0.62, -0.78)) + 0.25 * (pkGrain.w - 0.5));
    tone = pkScreen(tone, pkInkBlack, shade * 0.62, at, 0.034);
    float inked = clamp((far - rim) / pixel + 0.5, 0.0, 1.0) * (1.0 - clamp((far - rim - line) / pixel + 0.5, 0.0, 1.0));
    tone = mix(tone, pkInkBlack, inked);
    tone = mix(pkPaper(vec3(0.957, 0.914, 0.816), 0.4), tone, clamp((far - rim) / pixel + 0.5, 0.0, 1.0));
  } else {
    vec3 n = normalize(vNormalW);
    bool front = gl_FrontFacing;
    if (!front) n = -n;
    bool dark = pkLuma(vTone.rgb) < 0.16;
    if (uKind < 1.5) {
      /* Four crooked sides. Where the scrap came away last the sheet split and shows its core, the other sides hardly do. */
      float width = 0.085 * vSize;
      vec4 sides = vec4(room.x * (0.98 - 0.3 * chance(3.0)) - q.x - q.y * (chance(4.0) - 0.5) * 0.8, room.x * (0.98 - 0.3 * chance(5.0)) + q.x - q.y * (chance(6.0) - 0.5) * 0.8,
                        room.y * (0.98 - 0.3 * chance(7.0)) - q.y - q.x * (chance(8.0) - 0.5) * 0.5, room.y * (0.98 - 0.3 * chance(9.0)) + q.y - q.x * (chance(10.0) - 0.5) * 0.5) - width * 0.7;
      far = min(min(sides.x, sides.y), min(sides.z, sides.w));
      float last = floor(chance(12.0) * 4.0);
      vec4 split = vec4(last == 0.0, last == 1.0, last == 2.0, last == 3.0) * (0.75 + 0.5 * chance(13.0)) + 0.16 * vec4(chance(14.0), chance(15.0), chance(16.0), chance(17.0));
      vec4 near = 1.0 / pow(max(sides, 0.0) + width * 0.35, vec4(3.0));
      float band = min(dot(split, near) / dot(near, vec4(1.0)), 1.0);
      tone = !front ? pkPaper(vec3(0.867, 0.816, 0.706), 0.7) : dark ? pkBlack(0.9) : pkPaper(vTone.rgb, 0.7);
      if (front && !dark && chance(11.0) < 0.35) tone = pkScreen(tone, pkInkBlack, 0.12 + 0.4 * smoothstep(-1.0, 1.0, vAt.x), at, 0.03);
      vec4 torn = pkTornBand(tone, far, at, width, band);
      tone = torn.rgb;
      alpha = torn.a;
    } else {
      /* Snipped with scissors or punched: strips, round holes, corners. */
      float cut = chance(3.0);
      if (cut < 0.5) far = min(room.x * (1.0 - abs(vAt.x)), room.y * (1.0 - abs(vAt.y)) - q.x * (chance(4.0) - 0.5) * 0.3);
      else if (cut < 0.78) far = min(room.x, room.y) * 1.0 - length(q);
      else far = min(room.y + q.y, (room.y - q.y) * 0.62 - abs(q.x) * 0.9);
      alpha = clamp(far / fwidth(far) + 0.5, 0.0, 1.0);
      tone = pkPaper(front ? vTone.rgb : mix(vTone.rgb, vec3(0.957, 0.914, 0.816), 0.72), 0.5);
    }
    tone *= mix(0.40, 1.0, pkFacing(n)) * (1.0 + (dot(n, pkToLight) - 0.43) * 0.10);
  }
  if (alpha < 0.03) discard;
  pkFinish(tone, alpha);
}`;
