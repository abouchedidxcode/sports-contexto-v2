/**
 * A photo exposed for the press that prints the bodies: a line film that only keeps what is nearly black, a shade film for the dots, and the photo's own
 * colours in a few steps. Nothing is drawn that the photo does not show. The paper kit prints both plates with the same code as an arm or a shirt.
 */
export const FACE_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uPhoto;
uniform vec2 uSize;      // of the photo, pixels
uniform vec2 uPlates;    // of the plates, pixels
uniform float uLight;    // 1 when the photo is stored as light and has to be turned back into print values
uniform vec3 uSkin;      // typical skin, print values. x below 0: nobody measured it
uniform vec4 uThroat;    // lower end of the neck in pixels from the lower left, sine and cosine of the lean
uniform float uFace;     // eyes to chin, pixels
uniform float uPen;      // contour, pixels of the photo
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;

float luma(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); }
vec3 shown(vec3 c) { return uLight > 0.5 ? mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)) : c; }
/** Weighted with the cut-out, so nothing from outside bleeds in. */
vec4 look(vec2 uv, float level) { vec4 c = textureLod(uPhoto, uv, level); return vec4(shown(c.rgb) * c.a, c.a); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

/** The calmest of four neighbourhoods: skin comes out in clean areas, while the edge of an eyelid stays where it is. */
vec3 calm(vec2 uv) {
  vec2 texel = 1.0 / uSize;
  vec3 best = vec3(0.0);
  float least = 1e9;
  for (int corner = 0; corner < 4; corner++) {
    vec2 way = vec2(corner % 2 == 0 ? -1.0 : 1.0, corner < 2 ? -1.0 : 1.0);
    vec3 sum = vec3(0.0);
    float weight = 0.0, square = 0.0, mean = 0.0;
    for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
      vec4 c = look(uv + way * vec2(x, y) * 1.15 * texel, 0.0);
      float light = luma(c.rgb / max(c.a, 0.01));
      sum += c.rgb; weight += c.a; mean += light * c.a; square += light * light * c.a;
    }
    if (weight < 0.5) continue;
    mean /= weight;
    float spread = square / weight - mean * mean;
    if (spread < least) { least = spread; best = sum / weight; }
  }
  return best;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uPlates;
  vec2 at = uv * uSize;
  float inside = textureLod(uPhoto, uv, 0.0).a;
  vec4 far = look(uv, 2.6);
  vec4 wide = look(vec2(0.5, 0.5), 6.0);
  float typical = uSkin.x < 0.0 ? luma(wide.rgb / max(wide.a, 0.01)) : luma(uSkin);
  vec4 raw = look(uv, 0.0);
  vec3 tone = inside < 0.02 ? far.rgb / max(far.a, 0.01) : mix(calm(uv), raw.rgb / max(raw.a, 0.01), 0.7);
  float here = luma(tone);
  float around = luma(far.rgb / max(far.a, 0.01));

  /* Every photo is exposed for its own face, so eyes, nose and mouth read on dark and on light skin alike. Typical skin sits at one half. */
  float gain = clamp(0.5 / max(typical, 0.1), 0.8, 2.6);
  float crisp = clamp(here + (here - around) * 1.5, 0.0, 1.0);
  float level = crisp * gain;
  /* The line film: soft where it gets dark, so an eye in the shade stays an eye, and nearly solid only for hair, brows, nostrils and lashes. */
  float edge = (here - around * 0.965) * gain;
  float line = 0.62 * smoothstep(-0.035, -0.13, edge) * smoothstep(0.62, 0.30, level);
  line = max(line, 0.95 * pow(clamp((0.24 - level) / 0.24, 0.0, 1.0), 1.2));

  /* A few steps of tone instead of a smooth run, softly joined. */
  float value = clamp(here + (here - around) * 0.45, 0.0, 1.0);
  float steps = (floor(value * 8.0) + smoothstep(0.15, 0.85, fract(value * 8.0))) / 8.0;
  tone *= clamp(mix(value, steps, 0.5) / max(here, 0.04), 0.75, 1.3);
  float shade = smoothstep(0.55, 0.14, level) * 0.9;

  /* The throat runs into the drawn neck: its tone becomes the body's, and blue says how much of the sheet is gone. */
  vec2 away = at - uThroat.xy;
  float along = dot(away, uThroat.zw) / uFace;
  float joined = smoothstep(0.30, 0.09, along);
  vec3 skin = uSkin.x < 0.0 ? tone : min(uSkin * 1.28, vec3(0.96));
  shade = mix(shade, 0.16, joined * 0.85);
  line *= 1.0 - joined * 0.9;

  /* The kit darkens what lies under shade and under ink, so both are taken out of the colour here and the photo keeps its own tone on paper. */
  float own = luma(tone);
  float freed = clamp((own - 0.07 * line) / (1.0 - 0.9 * line) / max(own, 0.02), 1.0, 1.5);
  vec3 flats = tone * freed / ((1.0 - 0.42 * shade) * (1.0 - 0.2856 * shade));
  flats = mix(flats, skin, joined * 0.85);

  /* The contour lies inside the cut, heavier on the side away from the lamp, like the one around the shoulders. */
  float rim = 1.0;
  float swell = 0.78 + 0.5 * noise(at * 0.035);
  for (int i = 0; i < 16; i++) {
    float turn = float(i) * 0.3927;
    vec2 way = vec2(cos(turn), sin(turn));
    float heavy = 0.5 - 0.5 * dot(way, vec2(-0.6, 0.8));
    vec2 step1 = way * uPen * (0.5 + 0.75 * heavy) * swell / uSize;
    rim = min(rim, min(textureLod(uPhoto, uv + step1, 0.0).a, textureLod(uPhoto, uv + step1 * 0.5, 0.0).a));
  }
  line = max(line, (1.0 - smoothstep(0.35, 0.75, rim)) * smoothstep(0.04, 0.16, along));

  float cover = smoothstep(0.25, 0.65, inside);
  outFlats = vec4(clamp(flats, 0.0, 1.0) * cover, cover);
  outInk = vec4(line * cover, shade * cover, smoothstep(0.19, 0.055, along), cover);
}`;
