/** Distance fields and noise. Everybody in the crowd is modelled from these, no pictures anywhere. */
export const FIELD = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
/** Sharp crests with soft valleys, like pinched cloth. 0 to 1. */
float crest(vec3 p) { return 1.0 - abs(noise(p) * 2.0 - 1.0); }
/** Round little lumps, for curls. 0 to 1. */
float lumps(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float near = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z);
    vec3 o = g + vec3(hash(i + g), hash(i + g + 17.0), hash(i + g + 43.0)) * 0.8 - f;
    near = min(near, dot(o, o));
  }
  return 1.0 - sqrt(near);
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.0) / max(b, 1e-4); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float ring(vec3 p, float r, float t) { return length(vec2(length(p.xz) - r, p.y)) - t; }
/** A limb: a cone with round ends, from a to b. */
float limb(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a, pa = p - a;
  float l2 = max(dot(ba, ba), 1e-6), rr = r1 - r2, a2 = l2 - rr * rr, il = 1.0 / l2;
  float y = dot(pa, ba), z = y - l2;
  vec3 xx = pa * l2 - ba * y;
  float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il - r1;
  return (sqrt(x2 * a2 * il) + y * rr) * il - r1;
}
/** Where along a limb a point is, 0 to 1. */
float along(vec3 p, vec3 a, vec3 b) { vec3 ba = b - a; return clamp(dot(p - a, ba) / dot(ba, ba), 0.0, 1.0); }
mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

/* What a surface is made of. */
const float SKIN = 1.0, CLOTH = 2.0, HAIR = 3.0, WHITE = 4.0, BLACK = 5.0, TRIM = 6.0, DARK = 7.0, INNER = 8.0, GLOW = 8.25, NOBODY = 9.0;
vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }`;
