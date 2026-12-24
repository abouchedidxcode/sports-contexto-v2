/** Things on heads. `uHat`: kind, tilt sideways, size, turn. They are printed as TRIM, so they can take a spot colour. */
export const HAT_KINDS = ["none", "cap", "backcap", "beanie", "pompom", "bucket", "scarf", "wrap", "band", "visor", "bandana", "flatcap", "hood", "scrunchie", "shako", "straw"] as const;
export type HatKind = (typeof HAT_KINDS)[number];

export const HATS = /* glsl */ `
uniform vec4 uHat;

/** Hair is pressed flat under a hat. This is the space the hat takes. */
float under(vec3 p) {
  int kind = int(uHat.x + 0.5);
  if (kind == 0 || kind == 8 || kind == 9 || kind == 13) return 9.0;
  if (kind == 6 || kind == 12) return ell(p - vec3(0.0, 0.05, -0.06), vec3(0.47, 0.56, 0.56));
  return max(ell(p - vec3(0.0, 0.2, -0.05), vec3(0.8, 0.5, 0.8)), 0.17 - p.y + p.z * 0.08);
}

float capShape(vec3 at) {
  vec3 p = at;
  p.yz = spin(-0.2) * p.yz;
  float dome = ell(p - vec3(0.0, 0.165, -0.05), vec3(0.385 * uSkull.x, 0.375, 0.465 * uSkull.y));
  dome = max(dome, 0.17 - p.y) + 0.004 * smoothstep(0.02, 0.0, abs(p.x));
  float bend = 0.2 - p.x * p.x * 1.15 - max(p.z - 0.36, 0.0) * 0.12;
  float bill = ell(vec3(p.x, p.y - bend, p.z - 0.42), vec3(0.3, 0.024, 0.36));
  return smin(dome, max(bill, 0.24 - p.z), 0.015);
}

/** What a marching band wears: a tall drum with a short black peak, a braid, a round plate and a white plume. */
vec2 shako(vec3 p) {
  vec3 b = p - vec3(0.0, 0.17, -0.045);
  float r = length(b.xz * vec2(1.0, 0.87));
  vec2 best = vec2(max(r - 0.372 - b.y * 0.07, abs(b.y - 0.27) - 0.27) * 0.95, TRIM);
  best = nearer(best, vec2(max(abs(r - 0.375 - b.y * 0.07) - 0.016, abs(b.y - 0.035) - 0.035), BLACK));
  best = nearer(best, vec2(max(abs(r - 0.41) - 0.02, abs(b.y - 0.53) - 0.028), WHITE));
  float peak = p.y - 0.185 + p.x * p.x * 0.7 + max(p.z - 0.3, 0.0) * 0.35;
  best = nearer(best, vec2(max(max(length(vec2(p.x, (p.z - 0.33) * 1.07)) - 0.3, abs(peak) - 0.013), 0.2 - p.z) * 0.85, BLACK));
  float sag = 0.29 - 0.15 * cos(clamp(p.x * 3.6, -1.57, 1.57));
  best = nearer(best, vec2(max(length(vec2(r - 0.395 - b.y * 0.07, b.y - sag)) - 0.017 - 0.006 * sin(p.x * 90.0), 0.02 - p.z), WHITE));
  best = nearer(best, vec2(max(length(p.xy - vec2(0.0, 0.52)) - 0.085 - 0.018 * cos(atan(p.x, p.y - 0.52) * 8.0), abs(p.z - 0.4) - 0.045), WHITE));
  vec3 f = p - vec3(0.0, 1.0, 0.31);
  f.x -= f.y * 0.1;
  return nearer(best, vec2((ell(f, vec3(0.1, 0.34, 0.1)) - crest(vec3(f.x * 13.0 + f.y * 6.0, f.y * 8.0, f.z * 13.0)) * 0.035) * 0.8, WHITE));
}
/** Wide, soft and woven, with a ribbon. */
vec2 strawHat(vec3 p) {
  vec3 b = p - vec3(0.0, 0.19, -0.05);
  float r = length(b.xz * vec2(1.0, 0.94)), around = atan(b.x, b.z);
  float crown = max(ell(b, vec3(0.4, 0.4, 0.45)), -b.y);
  float wave = 0.03 * sin(around * 2.0 + 0.8) + 0.018 * sin(around * 5.0) - (r - 0.4) * 0.16;
  float brim = max(abs(b.y - wave) * 0.85 - 0.013, max(0.3 - r, r - 0.75 - 0.006 * sin(around * 17.0)));
  vec2 best = vec2(smin(crown, brim, 0.03), WHITE);
  return nearer(best, vec2(max(ell(b, vec3(0.42, 0.42, 0.47)), max(0.012 - b.y, b.y - 0.13)), TRIM));
}

vec2 hat(vec3 at) {
  int kind = int(uHat.x + 0.5);
  if (kind == 0) return vec2(9.0, TRIM);
  vec3 p = at;
  p.xy = spin(uHat.y) * p.xy;
  vec3 q = vec3(abs(p.x), p.yz);
  float around = atan(p.x, p.z);
  if (kind == 1) { p.xz = spin(uHat.w) * p.xz; return vec2(capShape(p), TRIM); }
  if (kind == 2) {
    vec3 b = vec3(-p.x, p.y, -p.z);
    b.yz = spin(0.16) * b.yz;
    float gap = length(vec2(p.x, (p.y - 0.17) * 1.25)) - 0.13;
    return vec2(max(capShape(b), -max(gap, 0.1 - p.z)), TRIM);
  }
  if (kind == 3 || kind == 4) {
    float d = ell(p - vec3(0.0, 0.18, -0.06), vec3(0.4 * uSkull.x, 0.42 + uHat.z * 0.06, 0.49 * uSkull.y));
    float fold = smoothstep(0.255, 0.235, p.y - p.z * 0.06);
    d = max(d - fold * 0.03 - 0.008 * sin(around * 44.0), 0.1 - p.y + p.z * 0.06);
    if (kind == 4) d = min(d, length(p - vec3(0.0, 0.66, -0.06)) - 0.1 - lumps(p * 16.0) * 0.05);
    return vec2(d, TRIM);
  }
  if (kind == 5) {
    float r = length(vec2(p.x, (p.z + 0.04) * 0.9));
    float crown = max(ell(p - vec3(0.0, 0.2, -0.04), vec3(0.39, 0.33, 0.45)), max(0.16 - p.y, p.y - 0.47));
    float slope = 0.21 - (r - 0.36) * 1.25;
    float brim = max(abs(p.y - slope) * 0.62 - 0.014, max(0.34 - r, r - 0.535));
    return vec2(smin(crown, brim, 0.03), TRIM);
  }
  if (kind == 6) {
    float d = ell(p - vec3(0.0, 0.06, -0.06), vec3(0.42 * uSkull.x, 0.49, 0.5));
    d = smin(d, limb(p, vec3(0.0, -0.33, -0.03), vec3(0.0, -0.95, -0.02), 0.3, 0.5), 0.16);
    d -= crest(vec3(p.x * 4.0 + p.y * 3.0, p.y * 7.0 - q.x * 7.0, p.z * 4.0) + uHair.w * 9.0) * 0.035;
    return vec2(smax(d, -ell(p - vec3(0.0, -0.1, 0.46), vec3(0.242 * uSkull.x, 0.345, 0.36)), 0.03), TRIM);
  }
  if (kind == 7) {
    float d = ell(p - vec3(0.0, 0.4, -0.12), vec3(0.43 + uHat.z * 0.05, 0.27 + uHat.z * 0.06, 0.47)) - 0.022 * sin((p.y * 1.3 + p.x * 0.7) * 34.0);
    return vec2(max(smin(d, max(cap(p, 0.05), 0.14 - p.y), 0.05), 0.13 - p.y), TRIM);
  }
  if (kind == 8) return vec2(max(cap(p, 0.03), abs(p.y - 0.215 - p.z * 0.04) - 0.055), TRIM);
  if (kind == 9) {
    float bill = ell(p - vec3(0.0, 0.18 - p.x * p.x * 0.8, 0.5), vec3(0.285, 0.018, 0.27));
    return vec2(min(max(cap(p, 0.03), abs(p.y - 0.2) - 0.045), max(bill, 0.28 - p.z)), TRIM);
  }
  if (kind == 10) {
    float d = max(cap(p, 0.03) - crest(p * vec3(9.0, 5.0, 9.0)) * 0.012, 0.155 - p.y + p.z * 0.05);
    float s = uHair.w > 0.5 ? 1.0 : -1.0;
    float knot = min(length(p - vec3(0.34 * s, 0.13, -0.2)) - 0.05, limb(p, vec3(0.34 * s, 0.13, -0.2), vec3(0.45 * s, -0.12, -0.18), 0.03, 0.045));
    return vec2(min(d, knot), TRIM);
  }
  if (kind == 11) {
    float d = ell(p - vec3(0.0, 0.26, 0.03), vec3(0.42, 0.18, 0.53));
    d = max(smin(d, ell(p - vec3(0.0, 0.16, 0.48), vec3(0.26, 0.022, 0.17)), 0.03), 0.13 - p.y);
    return vec2(d - noise(p * 40.0) * 0.006, TRIM);
  }
  if (kind == 12) {
    float d = ell(p - vec3(0.0, 0.05, -0.1), vec3(0.47, 0.55, 0.56));
    d = smin(d, limb(p, vec3(0.0, -0.4, -0.12), vec3(0.0, -0.9, -0.15), 0.34, 0.46), 0.14) - crest(p * vec3(5.0, 7.0, 5.0) + uHair.w * 3.0) * 0.03;
    return vec2(smax(d, -ell(p - vec3(0.0, -0.08, 0.5), vec3(0.32, 0.47, 0.5)), 0.05), TRIM);
  }
  if (kind == 14) return shako(p);
  if (kind == 15) return strawHat(p);
  float s = uHair.w > 0.5 ? 1.0 : -1.0;
  vec3 t = vec3(p.x * s, p.yz) - vec3(0.2, 0.42, -0.42);
  t.xy = spin(1.35) * t.xy;
  return vec2(ring(t, 0.07, 0.05) - 0.012 * sin(atan(t.x, t.z) * 12.0), TRIM);
}`;
