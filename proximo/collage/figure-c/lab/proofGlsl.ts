/** A small printing press for the bench only. In the game the paper kit does this. */
export const PROOF_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const TOOLS = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fibre(vec2 p) { return noise(p * 60.0) * 0.4 + noise(p * 170.0) * 0.35 + noise(p * vec2(420.0, 90.0)) * 0.25; }
/** Printed dots, turned 45 degrees. Coverage follows tone; dark tones leave light holes. */
float dots(vec2 at, float tone, float pitch) {
  vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * at / pitch;
  float wave = 0.5 + 0.25 * (cos(6.2831853 * q.x) + cos(6.2831853 * q.y));
  float soft = clamp(length(vec2(dFdx(q.x), dFdy(q.x))) * 1.5, 0.03, 1.0);
  float level = mix(1.0 + soft * 1.4, -soft * 0.4, tone);
  float solid = smoothstep(level - soft, level + soft, wave);
  return mix(solid, tone, smoothstep(0.35, 0.7, soft));
}
const vec3 INK = vec3(0.09, 0.071, 0.059);
const vec3 CREAM = vec3(0.957, 0.914, 0.816);
const vec3 NEWS = vec3(0.898, 0.86, 0.765);
float luma(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); }
`;

export const PROOF_FRAGMENT = /* glsl */ `
uniform sampler2D uFlats;
uniform sampler2D uPlate;
uniform vec2 uSize;
uniform vec2 uSeed;
uniform float uNews;
uniform float uPitch;
uniform vec4 uHands[2]; // metres in the picture, from the wrist to the fingertips
uniform float uGrip;    // how far fingers spread. 0 prints the whole figure on its paper, more only the hands
varying vec2 vUv;
${TOOLS}
float beside(vec2 p, vec4 line) { vec2 way = line.zw - line.xy; vec2 q = p - line.xy; return length(q - way * clamp(dot(q, way) / max(dot(way, way), 1e-6), 0.0, 1.0)); }
void main() {
  float only = 1.0;
  if (uGrip > 0.0) only = step(min(beside(vUv * uSize, uHands[0]), beside(vUv * uSize, uHands[1])), uGrip);
  if (only < 0.5) discard;
  vec2 at = vUv * uSize + uSeed;
  float grain = fibre(at);
  vec3 paper = CREAM * (0.955 + grain * 0.075);
  vec2 slip = vec2(0.0035, -0.003) / uSize;
  vec4 plate = texture2D(uPlate, vUv);
  /* For the newspaper the light on skin is read softly, so its fine specks do not fight with the coarse dots. */
  float calm = uNews * 2.4;
  vec4 flats = texture2D(uFlats, vUv + slip);
  float body = texture2D(uPlate, vUv + slip).a;
  float shade = plate.g / max(plate.a, 0.001);
  vec3 colour = flats.rgb / max(body, 0.001);
  if (calm > 0.0) colour = mix(colour, texture2D(uFlats, vUv + slip, calm).rgb / max(texture2D(uPlate, vUv + slip, calm).a, 0.001), step(0.5, flats.a));
  float natural = flats.a;
  float speck = (noise(at * 330.0) - 0.5) * 0.12;
  /* Newsprint: skin becomes grey by its own darkness and the light on it. */
  float light = luma(colour);
  float gain = mix(1.0, 0.54 / max(light, 0.13), 0.42);
  float dark = clamp(1.06 - light * (1.0 - 0.66 * shade) * gain * 1.22, 0.0, 1.0);
  vec3 news = mix(paper, INK, dots(at, clamp(dark + speck, 0.0, 1.0), uPitch) * 0.95);
  vec3 full = mix(colour, colour * vec3(0.30, 0.22, 0.22), dots(at, clamp(shade * 0.92 + speck, 0.0, 1.0), uPitch) * 0.92);
  vec3 spot = mix(colour, INK, dots(at, clamp(shade * 0.86 + speck, 0.0, 1.0), uPitch) * 0.94);
  spot *= 0.965 + grain * 0.07;
  vec3 print = mix(spot, mix(full, news, uNews), natural);
  vec3 tone = mix(paper, print, smoothstep(0.35, 0.65, body));
  /* The black plate goes on last and catches the fibre a little. */
  float ink = plate.r * (1.0 - smoothstep(0.78, 0.95, noise(at * 260.0 + 7.0)) * 0.35);
  tone = mix(tone, INK, smoothstep(0.12, 0.88, ink));
  gl_FragColor = vec4(tone, uGrip > 0.0 ? smoothstep(0.35, 0.65, max(body, plate.a)) : 1.0);
}`;

/** The photo becomes a drawing on the same page: ink where it is darker than its surroundings, a few flat tones, dots in the shade. */
export const HEAD_FRAGMENT = /* glsl */ `
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform vec2 uTexel;
uniform float uNews;
uniform float uPitch;
varying vec2 vUv;
${TOOLS}
vec4 soft(vec2 at, float radius) {
  vec4 sum = texture2D(uPhoto, at) * 0.2;
  for (int i = 0; i < 8; i++) { float turn = float(i) * 0.7854; sum += texture2D(uPhoto, at + vec2(cos(turn), sin(turn)) * radius * uTexel) * 0.1; }
  return sum;
}
void main() {
  vec4 photo = soft(vUv, 0.8);
  if (photo.a < 0.02) discard;
  vec4 near = soft(vUv, 1.5);
  vec4 far = textureLod(uPhoto, vUv, 2.6);
  vec4 middle = textureLod(uPhoto, vec2(0.5, 0.5), 6.0);
  float here = luma(near.rgb / max(near.a, 0.01));
  float around = luma(far.rgb / max(far.a, 0.01));
  float typical = luma(middle.rgb / max(middle.a, 0.01));
  vec2 at = vUv * uSize;
  float grain = fibre(at + 3.0);
  vec3 paper = CREAM * (0.955 + grain * 0.075);
  /* Ink line: much darker than the neighbourhood, or black anyway. */
  float gain = clamp(0.5 / max(typical, 0.1), 0.8, 2.6);
  float edge = (here - around * 0.965) * gain;
  float line = smoothstep(-0.028, -0.085, edge) * smoothstep(0.75, 0.45, here * gain);
  line = max(line, smoothstep(0.17, 0.09, here * gain));
  float speck = (noise(at * 330.0) - 0.5) * 0.12;
  float crisp = clamp(here + (here - around) * 1.3, 0.0, 1.0);
  /* Every photo is exposed for its own face, so eyes, nose and mouth read on dark and on light skin alike. */
  float level = clamp(crisp * gain, 0.0, 1.0);
  float dark = clamp(1.0 - level * 1.06, 0.0, 1.0);
  dark = mix(dark, dark * dark * (3.0 - 2.0 * dark), 0.55);
  vec3 news = mix(paper, INK, dots(at, clamp(dark + speck, 0.0, 1.0), uPitch) * 0.95);
  news = mix(news, mix(paper, INK, dark), 0.25);
  vec3 plain = photo.rgb / max(photo.a, 0.01);
  float lift = mix(1.0, clamp(0.42 / max(typical, 0.1), 0.9, 1.7), 0.6);
  vec3 full = clamp(plain * lift, 0.0, 1.0);
  float value = clamp(crisp * lift, 0.0, 1.0);
  float steps = (floor(value * 7.0) + smoothstep(0.25, 0.75, fract(value * 7.0))) / 7.0;
  full *= mix(1.0, clamp(steps / max(value, 0.05), 0.8, 1.25), 0.6);
  full = mix(vec3(luma(full)), full, 1.1) * vec3(1.02, 1.0, 0.95);
  full = mix(full, full * vec3(0.42, 0.32, 0.32), dots(at, clamp(smoothstep(0.5, 0.08, value) * 0.62 + speck, 0.0, 1.0), uPitch) * 0.7);
  full *= 0.965 + grain * 0.07;
  vec3 tone = mix(full, news, uNews);
  float skipped = smoothstep(0.78, 0.95, noise(at * 260.0 + 7.0)) * 0.3;
  tone = mix(tone, INK, line * (1.0 - skipped));
  /* The contour, inside the edge of the photo. */
  float inside = texture2D(uPhoto, vUv).a;
  float rim = 1.0;
  for (int i = 0; i < 12; i++) { float turn = float(i) * 0.5236; rim = min(rim, texture2D(uPhoto, vUv + vec2(cos(turn), sin(turn)) * (2.6 + 1.2 * cos(turn - 5.6)) * uTexel).a); }
  float down = smoothstep(0.9, 0.8, 1.0 - vUv.y);
  tone = mix(tone, INK, (1.0 - smoothstep(0.35, 0.75, rim)) * down);
  /* The throat fades into the drawn neck. */
  gl_FragColor = vec4(tone, smoothstep(0.3, 0.7, inside) * smoothstep(0.0, 0.09, vUv.y));
}`;

export const PLAIN_FRAGMENT = /* glsl */ `
uniform vec3 uTone;
uniform float uAlpha;
uniform vec2 uSize;
varying vec2 vUv;
${TOOLS}
void main() { gl_FragColor = vec4(uTone * (0.955 + fibre(vUv * uSize) * 0.075), uAlpha); }`;

export const BALL_FRAGMENT = /* glsl */ `
uniform mat3 uTurn;
uniform float uPitch;
uniform vec2 uSize;
varying vec2 vUv;
${TOOLS}
float seam(float away) { float soft = fwidth(away) + 1e-4; return smoothstep(0.034 + soft, 0.034 - soft, abs(away)); }
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * 1.0;
  float r = length(p);
  float soft = fwidth(r);
  if (r > 1.0 + soft) discard;
  vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
  vec3 q = uTurn * n;
  float ink = max(seam(q.x), seam(q.y));
  float curve = length(vec2(abs(q.x) - 1.12, q.z)) - 0.72;
  ink = max(ink, seam(curve));
  ink = max(ink, smoothstep(0.93 - soft, 0.93 + soft, r));
  float light = dot(n, normalize(vec3(-0.5, 0.66, 0.56)));
  float shade = smoothstep(0.6, -0.1, light) * 0.75;
  vec2 at = vUv * uSize;
  vec3 tone = mix(vec3(0.93, 0.42, 0.13) * (0.955 + fibre(at) * 0.075), INK, dots(at, shade, uPitch) * 0.92);
  gl_FragColor = vec4(mix(tone, INK, ink), 1.0);
}`;
