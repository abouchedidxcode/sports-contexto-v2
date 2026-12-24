/**
 * The studio itself: one hard lamp high on the left, hardly any fill, a camera looking slightly down.
 * A subject gives `vec2 scene(vec3)` (distance and material), `float caster(vec3)` (what throws shadows), `float drawn(vec3, float)` (albedo),
 * `float coloured(vec3, float)` (1 where the game may print another colour) and `float least(float)` (light a material has even in the dark).
 * Pictures are taken straight on to a standing card, so a point at height y on the card's plane lands at height y in the picture.
 */
export const LIGHT = /* glsl */ `
uniform vec4 uFrame;   // left, bottom, width, height of the picture in scene units
uniform vec2 uPixels;  // picture size
uniform float uUnit;   // scene units in one world unit
uniform float uGrid;   // samples along one side of a pixel
layout(location = 0) out vec4 photo; // light, cover, shine, 1
layout(location = 1) out vec4 stuff; // skin, cloth, hair, trim

const vec3 KEY = normalize(vec3(-0.58, 0.60, 0.55));
const vec3 RIM = normalize(vec3(0.72, 0.42, -0.55));
const vec3 LOOK = vec3(0.0, -0.2419, -0.9703);

vec3 normalAt(vec3 p) {
  float e = 0.0028 * uUnit;
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * scene(p + k.xyy * e).x + k.yyx * scene(p + k.yyx * e).x + k.yxy * scene(p + k.yxy * e).x + k.xxx * scene(p + k.xxx * e).x);
}
float shadowed(vec3 p) {
  float open = 1.0, t = 0.012 * uUnit;
  for (int i = 0; i < 48; i++) {
    float d = caster(p + KEY * t);
    open = min(open, 11.0 * d / t);
    t += clamp(d * 0.7, 0.007 * uUnit, 0.08 * uUnit);
    if (open < 0.003 || t > 1.6 * uUnit) break;
  }
  open = clamp(open, 0.0, 1.0);
  return open * open * (3.0 - 2.0 * open);
}
float openness(vec3 p, vec3 n) {
  float shut = 0.0, weight = 1.0;
  for (int i = 1; i <= 5; i++) {
    float h = 0.016 * uUnit * float(i * i) * 0.55;
    shut += (h - scene(p + n * h).x) * weight / (h * 5.0);
    weight *= 0.9;
  }
  return clamp(1.0 - shut * 1.25, 0.0, 1.0);
}

void main() {
  vec4 light = vec4(0.0), kinds = vec4(0.0);
  int grid = int(uGrid);
  for (int sy = 0; sy < grid; sy++) for (int sx = 0; sx < grid; sx++) {
    vec2 at = (gl_FragCoord.xy + (vec2(sx, sy) + 0.5) / uGrid - 0.5) / uPixels;
    vec3 from = vec3(uFrame.xy + at * uFrame.zw, 0.0) - LOOK * 1.5 * uUnit;
    float t = 0.0;
    vec2 hit = vec2(1.0, 0.0);
    for (int i = 0; i < 150; i++) {
      hit = scene(from + LOOK * t);
      if (hit.x < 0.0009 * uUnit || t > 3.0 * uUnit) break;
      t += hit.x * 0.62;
    }
    if (hit.x > 0.006 * uUnit || hit.y > 8.5) continue;
    /* All the way down to the surface, or the lamp draws contour lines on it. */
    for (int i = 0; i < 4; i++) t += scene(from + LOOK * t).x * 0.75;
    vec3 p = from + LOOK * t;
    vec3 n = normalAt(p);
    float albedo = drawn(p, hit.y);
    float open = openness(p, n);
    float key = max(dot(n, KEY), 0.0);
    key *= key > 0.0 ? shadowed(p + n * 0.004 * uUnit) : 0.0;
    float edge = 1.0 + dot(n, LOOK);
    float half_ = max(dot(n, normalize(KEY - LOOK)), 0.0);
    float gloss = hit.y == SKIN ? pow(half_, 14.0) * 0.2 : hit.y == HAIR ? pow(half_, 12.0) * (0.035 + albedo * 0.3) : hit.y == BLACK ? pow(half_, 30.0) * 0.7 : 0.03 * pow(half_, 8.0);
    float back = pow(clamp(edge, 0.0, 1.0), 2.2) * max(dot(n, RIM), 0.0) * open;
    float lum = albedo * (key * 1.16 + open * (0.045 + 0.035 * n.y) + back * 0.16) + gloss * min(key * 1.6, 1.0) + back * 0.012;
    lum = max(lum, albedo * least(hit.y) * (0.5 + 0.5 * open));
    light += vec4(lum, 1.0, key, 0.0);
    kinds += vec4(hit.y == SKIN, coloured(p, hit.y), hit.y == HAIR, hit.y == TRIM);
  }
  float all = uGrid * uGrid;
  photo = vec4(sqrt(clamp(light.x / max(light.y, 1.0), 0.0, 1.0)), light.y / all, light.z / max(light.y, 1.0), 1.0);
  stuff = kinds / max(light.y, 1.0);
}`;
