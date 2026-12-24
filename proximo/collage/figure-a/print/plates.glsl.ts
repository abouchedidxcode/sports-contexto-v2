/**
 * What every shape writes down before the press runs: flat colour, direction of the surface, garment, ink that was drawn by hand, distance and
 * openness. Three plain eight-bit targets, so any phone can do it.
 */
export const PLATES = /* glsl */ `
layout(location = 0) out vec4 outFlat;    /* colour, 1 for skin */
layout(location = 1) out vec4 outForm;    /* direction x and y, garment, ink */
layout(location = 2) out vec4 outDepth;   /* distance in two bytes, openness, extra shade */
uniform vec2 uHull;
void leave(vec3 colour, float skin, vec3 n, float garment, float ink, float z, float open, float shade) {
  float far = clamp(z * 0.4 + 0.5, 0.004, 0.996) * 255.0;
  outFlat = vec4(colour, skin);
  outForm = vec4(n.xy * 0.5 + 0.5, garment, uHull.x > 0.0 ? 1.0 : clamp(ink, 0.0, 1.0));
  outDepth = vec4(floor(far) / 255.0, fract(far), open, clamp(shade * 0.5 + 0.5, 0.0, 1.0));
}
const float SKIN = 0.0;
const float JERSEY = 0.2;
const float SHORTS = 0.4;
const float SOCKS = 0.6;
const float SHOES = 0.8;
const float BANDS = 1.0;
/** A stroke of ink, "wide" metres from edge to edge, soft over one pixel. */
float stroke(float away, float wide, float pixel) { return 1.0 - smoothstep(wide * 0.5 - pixel * 0.6, wide * 0.5 + pixel * 0.6, abs(away)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** Creases: they turn the light and leave a tapering stroke. */
export const CREASES = /* glsl */ `
uniform vec4 uFold[84];
void crease(inout vec3 n, inout float ink, vec3 p, int first, int last, float line, float pixel) {
  vec3 turned = n;
  for (int i = first; i < last; i++) {
    vec4 a = uFold[i * 3]; vec4 b = uFold[i * 3 + 1]; vec4 c = uFold[i * 3 + 2];
    vec3 ab = b.xyz - a.xyz;
    float t = clamp(dot(p - a.xyz, ab) / dot(ab, ab), 0.0, 1.0);
    vec3 v = p - a.xyz - ab * t - c.xyz * (4.0 * t * (1.0 - t));
    float deep = dot(v, n);
    v -= n * deep;
    float away = length(v);
    float near = 1.0 - smoothstep(0.05, 0.1, abs(deep));
    float taper = smoothstep(0.0, 0.1, t) * (1.0 - t * t);
    float wide = a.w * (1.15 - 0.45 * t);
    float x = away / wide;
    if (x > 3.4 || near <= 0.0 || taper <= 0.0) continue;
    /* A valley with a ridge on both sides. */
    float slope = 2.0 * x * exp(-x * x) - 1.1 * (x - 1.7) * exp(-(x - 1.7) * (x - 1.7) * 1.4);
    turned -= (v / max(away, 1e-5)) * (slope * b.w * taper * near / wide);
    ink = max(ink, stroke(away, line * c.w * (0.25 + 1.15 * taper * (1.0 - 0.5 * t)), pixel) * step(0.06, taper) * near);
  }
  n = normalize(turned);
}
`;
