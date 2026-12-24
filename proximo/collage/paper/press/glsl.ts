/** Bending. The piece's origin never moves; the sheet rolls around one axis, so it curls like paper and never stretches. */
export const BEND = /* glsl */ `
uniform vec4 uBend; // curl per unit to the right, curl per unit upwards, twist per unit upwards, middle of the sheet
vec3 bendPaper(vec3 p, inout vec3 n) {
  float turn = uBend.z * p.y;
  float ct = cos(turn), st = sin(turn);
  float across = p.x - uBend.w;
  p = vec3(uBend.w + across * ct + p.z * st, p.y, p.z * ct - across * st);
  n = vec3(n.x * ct + n.z * st, n.y, n.z * ct - n.x * st);
  float k = length(uBend.xy);
  if (k < 1e-5) return p;
  vec2 d = uBend.xy / k;
  float s = dot(p.xy, d);
  vec2 rest = p.xy - d * s;
  float a = k * s;
  float ca = cos(a), sa = sin(a);
  vec3 middle = vec3(rest + d * (sa / k), (1.0 - ca) / k);
  vec3 up = vec3(-d * sa, ca);
  float nd = dot(n.xy, d);
  n = vec3(n.xy - d * nd, 0.0) + vec3(d * ca, sa) * nd + up * n.z;
  return middle + up * p.z;
}`;

export const PRINT_VERTEX = /* glsl */ `
attribute vec2 rim;
varying vec2 vUv;
varying vec2 vPaper;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vPart;
${BEND}
void main() {
  vec3 n = normal;
  vec3 p = bendPaper(position, n);
  vUv = uv;
  vPaper = position.xy;
  vPart = rim.x;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** Everything here works in print values (what a designer picks on screen), so a colour that goes in comes out exactly. */
export const PRINT_FRAGMENT = /* glsl */ `
uniform sampler2D uInk;
uniform sampler2D uKey;
uniform sampler2D uPhoto;
uniform sampler2D uFlats;
uniform sampler2D uPlate;
uniform float uFigure;
uniform vec4 uHas; // ink, key, photo, photo is stored as light
uniform vec3 uPaper;
uniform vec3 uBack;
uniform vec3 uInkTone;
uniform vec3 uSpot1;
uniform vec3 uSpot2;
uniform vec3 uSpot3;
uniform vec4 uMix; // news, blackout, slip, lift
uniform vec3 uLight;
uniform vec2 uSeed;
uniform float uFlat;
varying vec2 vUv;
varying vec2 vPaper;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vPart;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 toPrint(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }

float screenTone(vec2 at, float tone, float pitch) {
  float c = 0.70710678;
  vec2 q = mat2(c, c, -c, c) * at / pitch;
  float pixel = length(fwidth(q)) * 0.7071;
  vec2 cell = fract(q) - 0.5;
  float wave = 0.5 + 0.25 * (cos(6.2831853 * q.x) + cos(6.2831853 * q.y));
  float soft = clamp(pixel * 1.6, 0.02, 1.0);
  float dots = smoothstep(-soft, soft, tone - wave + (tone - 0.5) * soft);
  return mix(dots, tone, smoothstep(0.32, 0.55, pixel));
}

void main() {
  vec3 n = normalize(vNormalW);
  float side = vPart;
  if (uFlat > 0.5 && !gl_FrontFacing) { side = 2.0; n = -n; }
  float grain = noise((vPaper + uSeed) * 90.0) * 0.5 + noise((vPaper + uSeed) * 240.0) * 0.5;
  vec3 paper = uPaper;
  vec3 tone = paper;
  float cover = 1.0;
  if (side < 0.5) {
    if (uHas.y > 0.5) {
      vec2 off = vec2(0.0042, -0.003) * uMix.z;
      vec3 a = texture2D(uKey, vUv + off).rgb;
      vec3 b = texture2D(uKey, vUv - off * 0.6).rgb;
      float skin = a.g * b.b;
      float first = a.g * (1.0 - a.b);
      float second = b.b * (1.0 - b.g);
      vec3 grey = vec3(dot(uSpot3, vec3(0.3, 0.55, 0.15)));
      float dark = 1.0 - grey.r;
      vec3 printed = mix(paper, uInkTone, screenTone(vPaper, dark * 0.72, 0.03) * 0.86);
      tone = mix(tone, uSpot1, first);
      tone = mix(tone, uSpot2, second);
      tone = mix(tone, mix(uSpot3, printed, uMix.x), skin);
    }
    if (uFigure > 0.5) {
      vec2 off = vec2(0.0042, -0.003) * uMix.z;
      vec4 plate = texture2D(uPlate, vUv);
      vec4 flats = texture2D(uFlats, vUv + off);
      float body = texture2D(uPlate, vUv + off).a;
      float light = dot(flats.rgb, vec3(0.3, 0.55, 0.15)) * (1.0 - plate.g * 0.7);
      vec3 news = mix(paper, uInkTone, screenTone(vPaper, 1.0 - smoothstep(0.06, 0.9, light), 0.03) * 0.92);
      vec3 natural = mix(flats.rgb * (1.0 - plate.g * 0.45), uInkTone, screenTone(vPaper, plate.g * 0.5, 0.03) * 0.5);
      vec3 spot = mix(flats.rgb, uInkTone, screenTone(vPaper, plate.g * 0.85, 0.03) * 0.92);
      tone = mix(tone, mix(spot, mix(natural, news, uMix.x), flats.a), body);
      tone = mix(tone, uInkTone, plate.r);
    }
    if (uHas.z > 0.5) {
      vec4 photo = texture2D(uPhoto, vUv);
      if (uHas.w > 0.5) photo.rgb = toPrint(photo.rgb);
      float lum = dot(photo.rgb, vec3(0.3, 0.55, 0.15));
      float dark = 1.0 - smoothstep(0.08, 0.86, lum);
      vec3 news = mix(paper, uInkTone, screenTone(vPaper, dark, 0.03) * 0.92);
      tone = mix(tone, mix(photo.rgb, news, uMix.x), photo.a);
    }
    if (uHas.x > 0.5) tone = mix(uInkTone, tone, texture2D(uInk, vUv).r);
    tone = mix(tone, vec3(1.0), uMix.w * 0.25);
    tone = mix(tone, vec3(0.105, 0.098, 0.09) + (grain - 0.5) * 0.05, uMix.y);
  } else if (side < 1.5) {
    tone = mix(uPaper, vec3(1.0), 0.25) * 0.93;
  } else {
    tone = uBack;
  }
  tone *= 0.97 + grain * 0.06;
  float facing = dot(n, uLight);
  float lit = mix(0.6, 1.0, smoothstep(-0.25, 0.3, facing));
  gl_FragColor = vec4(toLight(clamp(tone * lit, 0.0, 1.0)), 1.0);
  #include <colorspace_fragment>
}`;
