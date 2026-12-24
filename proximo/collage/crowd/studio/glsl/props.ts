/** Things in hands, and things that have left the hand. `uProp`: kind, which hand, turn or shape. `uPropAt` and `uPropWay` say where and which way, for the ones that do not simply sit in a hand. */
export const PROPS = ["none", "cup", "camera", "finger", "towel", "programme", "trumpet", "boombox", "ball", "popcorn", "soda", "sparkler", "press", "kernels", "star", "note", "notes", "flash"] as const;
export type Prop = (typeof PROPS)[number];

export const HELD = /* glsl */ `
uniform vec4 uProp;
uniform vec4 uPropAt;
uniform vec4 uPropWay;
uniform vec3 uCrown; // middle of the head that belongs here

/** Tone of the print on a prop, 1 is untouched. Set by whoever asks for the prop last. */
float gMark;

mat3 facing(vec3 way) {
  vec3 z = normalize(way), x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
  return mat3(x, cross(z, x), z);
}
/** Spikes of paper around a point, flat toward the camera. */
float star(vec3 q, float size, float seed, float thick) {
  if (length(q) > size * 1.5) return length(q) - size * 1.35;
  float d = length(q) - size * 0.13;
  for (int i = 0; i < 11; i++) {
    float f = float(i), a = (f + hash(vec3(f, seed, 2.0)) * 0.7) * 0.5712 + seed;
    float far = size * (0.45 + 0.65 * hash(vec3(f, seed, 7.0)));
    d = min(d, limb(q, vec3(0.0), vec3(cos(a) * far, sin(a) * far, 0.0), thick, thick * 0.15));
  }
  return d;
}
vec2 trumpet(vec3 p) {
  vec3 q = (p - uPropAt.xyz) * facing(uPropWay.xyz);
  float bell = length(q.xy) - 0.012 - 0.105 * pow(clamp((q.z - 0.36) / 0.3, 0.0, 1.0), 2.6);
  float d = max(bell, max(q.z - 0.66, 0.1 - q.z));
  d = max(d, -max(length(q.xy) + 0.012 - 0.018 - 0.105 * pow(clamp((q.z - 0.36) / 0.3, 0.0, 1.0), 2.6), 0.6 - q.z));
  d = min(d, limb(q, vec3(0.0, 0.0, 0.0), vec3(0.0, 0.0, 0.16), 0.012, 0.012));
  d = min(d, ell(q, vec3(0.02, 0.02, 0.026)));
  vec3 l = vec3(q.x - 0.012, q.y + 0.045, q.z - clamp(q.z, 0.15, 0.4));
  d = min(d, length(vec2(l.x, length(vec2(abs(l.y) - 0.0, l.z)) - 0.04)) - 0.0125);
  vec3 v = vec3(q.x, q.y + 0.02, q.z - 0.225 - 0.044 * clamp(floor((q.z - 0.203) / 0.044), 0.0, 2.0));
  d = min(d, max(length(v.xz) - 0.018, abs(v.y) - 0.075));
  gMark = q.z > 0.18 && q.z < 0.36 && length(v.xz) < 0.03 ? 0.62 : 1.0;
  return vec2(d * 0.8, TRIM);
}
vec2 boombox(vec3 p) {
  vec3 q = (p - uPropAt.xyz) * facing(uPropWay.xyz);
  q.xy = spin(uProp.z) * q.xy;
  vec3 s = vec3(abs(q.x) - 0.185, q.y + 0.012, q.z - 0.075);
  float d = box(q, vec3(0.3, 0.135, 0.075), 0.022);
  float cone = max(length(s.xy) - 0.1, abs(s.z) - 0.012);
  float handle = max(abs(box(q - vec3(0.0, 0.15, -0.02), vec3(0.2, 0.05, 0.012), 0.012)) - 0.01, -q.y + 0.13);
  vec2 best = vec2(min(d, handle), WHITE);
  gMark = box(q - vec3(0.0, -0.012, 0.0), vec3(0.075, 0.062, 0.2), 0.01) < 0.0 ? (abs(q.y + 0.012) < 0.024 && abs(abs(q.x) - 0.03) < 0.018 ? 0.9 : 0.1) : q.y > 0.075 ? (fract(q.x * 21.0) < 0.55 && q.y < 0.105 ? 0.12 : 0.66) : 0.78;
  float r = length(s.xy);
  best = nearer(best, vec2(cone, r < 0.082 && r > 0.03 ? TRIM : BLACK));
  best = nearer(best, vec2(limb(q, vec3(0.24, 0.13, -0.05), vec3(0.36, 0.4, -0.07), 0.006, 0.004), WHITE));
  return best;
}
vec2 basketball(vec3 p) {
  vec3 q = (p - uPropAt.xyz) / 0.155;
  float d = (length(q) - 1.0) * 0.155;
  q.xy = spin(0.42) * q.xy;
  q.xz = spin(uProp.z) * q.xz;
  float seam = min(min(abs(q.y), abs(q.x)), abs(length(vec2(abs(q.z) - 1.28, q.x)) - 0.86));
  gMark = seam < 0.045 ? 0.05 : 0.92 + 0.08 * noise(p * 160.0);
  return vec2(d + (seam < 0.03 ? 0.003 : 0.0), TRIM);
}
vec2 popcorn(vec3 p) {
  vec3 q = (p - uPropAt.xyz) * facing(uPropWay.xyz);
  float r = 0.1 + q.y * 0.2;
  float tub = max(length(q.xz) - r, abs(q.y) - 0.125) * 0.9;
  float heap = ell(q - vec3(0.0, 0.125, 0.0), vec3(0.12, 0.055, 0.12)) - lumps(q * 24.0) * 0.022;
  vec2 best = nearer(vec2(tub, fract(atan(q.x, q.z) * 1.91) < 0.5 ? TRIM : WHITE), vec2(heap * 0.7, WHITE));
  gMark = 1.0;
  return best;
}
/** Popcorn in the air. The turn says how far it has spread. */
vec2 kernels(vec3 p) {
  float d = 9.0, far = uProp.z;
  for (int i = 0; i < 15; i++) {
    vec3 h = vec3(hash(vec3(float(i), 1.0, 3.0)), hash(vec3(float(i), 2.0, 5.0)), hash(vec3(float(i), 3.0, 7.0)));
    vec3 q = p - vec3((h.x - 0.5) * (0.2 + far * 0.75), (h.y - 0.35) * (0.16 + far * 0.55) - far * far * 0.12 * h.z, (h.z - 0.5) * 0.12);
    q.xy = spin(h.z * 6.0 + far * 4.0) * q.xy;
    float near = length(q) - 0.04;
    d = min(d, near > 0.02 ? near : min(length(q - vec3(0.013, 0.004, 0.0)), min(length(q + vec3(0.012, -0.007, 0.0)), length(q + vec3(0.0, 0.014, 0.006)))) - 0.0165 - lumps(q * 60.0) * 0.004);
  }
  return vec2(d * 0.8, WHITE);
}
/** Notes cut from paper: one alone, or two on a beam. */
vec2 note(vec3 p, bool pair) {
  float d = 9.0;
  for (int i = 0; i < (pair ? 2 : 1); i++) {
    vec2 q = p.xy - vec2(pair ? float(i) * 0.15 - 0.075 : -0.02, pair ? float(i) * 0.03 - 0.1 : -0.1);
    d = min(d, ell(vec3(spin(0.45) * q, 0.0), vec3(0.054, 0.038, 1.0)));
    d = min(d, box(vec3(q - vec2(0.043, 0.115), 0.0), vec3(0.0095, 0.115, 1.0), 0.002));
    if (!pair) {
      vec2 f = q - vec2(0.05, 0.228);
      d = min(d, max(abs(f.y + 0.55 * f.x + 0.3 * sin(f.x * 14.0) * f.x) - 0.034 + f.x * 0.2, max(-f.x, f.x - 0.088)));
    }
  }
  if (pair) {
    vec2 b = p.xy - vec2(0.043, 0.115);
    d = min(d, max(abs(b.y - b.x * 0.2) - 0.024, abs(b.x) - 0.0845));
  }
  return vec2(max(d, abs(p.z) - 0.012) * 0.8, TRIM);
}
vec2 soda(vec3 p) {
  vec3 q = (p - uPropAt.xyz) * facing(uPropWay.xyz);
  float r = 0.052 + q.y * 0.11;
  float cup = max(length(q.xz) - r, abs(q.y) - 0.105) * 0.9;
  float lid = max(length(q.xz) - 0.074, abs(q.y - 0.108) - 0.012);
  float straw = min(limb(q, vec3(0.0, 0.1, 0.0), vec3(0.012, 0.215, 0.0), 0.0095, 0.0095), limb(q, vec3(0.012, 0.215, 0.0), vec3(uPropWay.w, 0.265, -0.03), 0.0095, 0.0095));
  gMark = 1.0;
  float band = q.y + 0.018 * sin(atan(q.x, q.z) * 5.0);
  vec2 best = vec2(cup, abs(band) < 0.045 ? TRIM : WHITE);
  best = nearer(best, vec2(lid, WHITE));
  return nearer(best, vec2(straw, TRIM));
}
vec2 sparkler(vec3 p, vec3 grip) {
  gMark = 9.0;
  return vec2(limb(p, grip - normalize(uPropWay.xyz) * 0.06, grip + normalize(uPropWay.xyz) * 0.3, 0.008, 0.007), BLACK);
}
/** What the press carries: a camera with a long lens, and a flash in the other hand. */
vec2 press(vec3 p, vec3 grip) {
  vec3 q = (p - uPropAt.xyz) * facing(uPropWay.xyz);
  float round_ = length(q.xy);
  float d = box(q, vec3(0.104, 0.064, 0.042), 0.014);
  d = min(d, box(q - vec3(0.0, 0.08, 0.0), vec3(0.04, 0.03, 0.036), 0.012));
  d = min(d, min(length(q.xz - vec2(0.072, 0.0)) - 0.016, 9.0) + max(abs(q.y - 0.07) - 0.012, 0.0));
  d = min(d, max(round_ - 0.047 - 0.009 * step(0.115, q.z) - 0.0025 * step(0.0, sin(q.z * 210.0)), abs(q.z - 0.115) - 0.08));
  gMark = 1.0;
  vec2 best = vec2(d, BLACK);
  best = nearer(best, vec2(max(abs(round_ - 0.054) - 0.007, abs(q.z - 0.186) - 0.012), TRIM));
  best = nearer(best, vec2(length(q - vec3(-0.017, 0.017, 0.186)) - 0.013, WHITE));
  if (uProp.z < 0.5) return best;
  vec3 way = normalize(vec3(uPropWay.x, 0.25, uPropWay.z)), top = grip + vec3(0.0, 0.17, 0.0);
  vec3 f = (p - top - way * 0.03) * facing(way);
  float dish = max(abs(length(f - vec3(0.0, 0.0, 0.12)) - 0.155) - 0.007, f.z - 0.03);
  best = nearer(best, vec2(limb(p, grip - vec3(0.0, 0.07, 0.0), top, 0.026, 0.022), BLACK));
  best = nearer(best, vec2(dish * 0.9, WHITE));
  return nearer(best, vec2(length(f) - 0.026, GLOW));
}

vec2 held(vec3 p) {
  int kind = int(uProp.x + 0.5);
  gMark = 1.0;
  if (kind == 0) return vec2(9.0, WHITE);
  if (kind == 8) return basketball(p);
  if (kind == 13) return kernels(p);
  if (kind == 14) return vec2(star(p, 0.2, uProp.z, 0.0085), GLOW);
  if (kind == 15 || kind == 16) return note(p, kind == 16);
  if (kind == 17) return vec2(star(p, 0.42, uProp.z, 0.03), GLOW);
  int which = int(uProp.y + 0.5), at = 9 + which * 2;
  vec3 wrist = uAllJoints[5 + which * 3].xyz, y = uAllJoints[at].xyz, z = uAllJoints[at + 1].xyz;
  vec3 x = cross(y, z) * (which == 0 ? 1.0 : -1.0);
  vec3 grip = wrist + y * 0.075 + z * 0.035;
  if (kind == 6) return trumpet(p);
  if (kind == 7) return boombox(p);
  if (kind == 9) return popcorn(p);
  if (kind == 10) return soda(p);
  if (kind == 11) return sparkler(p, grip);
  if (kind == 1) {
    vec3 q = p - grip - vec3(0.0, 0.02, 0.0);
    float r = 0.04 + q.y * 0.13;
    float cup = max(length(q.xz) - r, abs(q.y) - 0.085) * 0.9;
    return vec2(min(cup, max(length(q.xz) - r - 0.005, abs(q.y - 0.085) - 0.006)), abs(q.y + 0.01) < 0.035 ? CLOTH : WHITE);
  }
  if (kind == 12) return press(p, grip);
  if (kind == 2) {
    vec3 q = p - uCrown - vec3(0.02, 0.0, 0.215), l = q - vec3(0.012, -0.004, 0.05);
    float d = min(box(q, vec3(0.085, 0.052, 0.034), 0.012), box(q - vec3(-0.03, 0.062, 0.0), vec3(0.03, 0.02, 0.024), 0.008));
    d = min(d, max(length(l.xy) - 0.036, abs(l.z) - 0.036));
    return nearer(vec2(d, BLACK), vec2(box(q - vec3(-0.03, 0.064, 0.02), vec3(0.022, 0.012, 0.008), 0.003), WHITE));
  }
  if (kind == 3) {
    vec3 q = vec3(dot(p - wrist, x), dot(p - wrist, y), dot(p - wrist, z)) - vec3(0.0, 0.05, 0.0);
    float d = box(q - vec3(0.0, 0.05, 0.0), vec3(0.1, 0.12, 0.042), 0.036);
    d = smin(d, limb(q, vec3(-0.055, 0.12, 0.0), vec3(-0.055, 0.36, 0.0), 0.042, 0.036), 0.02);
    d = smin(d, limb(q, vec3(0.09, 0.02, 0.0), vec3(0.15, 0.09, 0.0), 0.036, 0.03), 0.025);
    d = max(d, -max(abs(abs(q.x - 0.03) - 0.028) - 0.005, max(0.085 - q.y, -q.z)));
    return vec2(d * 0.8, TRIM);
  }
  if (kind == 4) {
    vec3 a = uAllJoints[5].xyz + uAllJoints[9].xyz * 0.08, b = uAllJoints[8].xyz + uAllJoints[11].xyz * 0.08;
    if (abs(uProp.z) < 0.5) {
      float t = along(p, a, b);
      vec3 line = mix(a, b, t) + vec3(0.0, 0.05 * sin(t * 3.1416), 0.0);
      vec3 q = p - line;
      float drop = 0.15 + 0.02 * sin(t * 9.0);
      return vec2(max(max(abs(q.z - 0.018 * sin(t * 21.0 + q.y * 9.0)) - 0.011, abs(q.y + drop * 0.5) - drop * 0.5), length(p - mix(a, b, 0.5)) - length(b - a) * 0.5 - 0.05) * 0.7, abs(q.y + drop * 0.72) < 0.02 ? CLOTH : WHITE);
    }
    vec3 q = p - (which == 0 ? a : b);
    float t = clamp(q.x * uProp.z / 0.42, 0.0, 1.0);
    vec2 s = vec2(q.y - 0.10 * sin(t * 5.4) - 0.03, q.z - 0.05 * sin(t * 7.0));
    float wide = 0.03 + t * 0.085;
    return vec2(max(max(abs(s.y - 0.02 * sin(q.y * 40.0 + t * 9.0)) - 0.012, abs(s.x) - wide), max(-q.x * uProp.z - 0.01, q.x * uProp.z - 0.42)) * 0.55, abs(t - 0.86) < 0.05 ? CLOTH : WHITE);
  }
  vec3 mid = mix(uAllJoints[5].xyz, uAllJoints[8].xyz, 0.5) + vec3(0.0, 0.06, 0.03);
  vec3 q = p - mid;
  q.yz = spin(-0.75) * q.yz;
  q.z += abs(q.x) * 0.25;
  return vec2(box(q, vec3(0.125, 0.09, 0.006), 0.003) * 0.9, WHITE);
}`;
