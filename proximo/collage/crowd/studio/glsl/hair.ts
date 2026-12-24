/** Hair, one unit from chin to crown like the face. `uHair`: style, size, length, seed. */
export const HAIR_STYLES = ["bald", "buzz", "short", "flattop", "afro", "curls", "straight", "waves", "bob", "bun", "ponytail", "puffs", "braids", "locs", "mullet", "curtains", "spiky", "perm", "horseshoe", "cornrows", "pigtails"] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const HAIR = /* glsl */ `
uniform vec4 uHair;

float cap(vec3 p, float thick) { return ell(p - CROWN, crownSize() + thick); }
/** Trims a layer of hair to where hair grows: not on the face, not under the ears, down to the nape. */
float trimmed(float d, vec3 p, float soft) {
  float hem = mix(-0.34, -0.04, smoothstep(-0.22, 0.12, p.z));
  return smax(smax(d, hem - p.y, soft), -faceOpening(p), soft);
}
/** Strands along the way hair is combed. */
float strands(vec3 p, vec3 way) { return noise(p * way + uHair.w * 7.0) * 0.65 + noise(p * way * 2.1 + uHair.w) * 0.35; }

/** Two locks hanging in front of the shoulders and a curtain behind the neck. */
float hanging(vec3 p, float low, float thick, float wide) {
  vec3 q = vec3(abs(p.x), p.yz);
  float side = limb(q, vec3(0.3 + wide * 0.3, 0.1, -0.02), vec3(0.3 + wide, low, 0.02), thick, thick * 0.85);
  float back = ell(p - vec3(0.0, low * 0.45, -0.24), vec3(0.36 + wide, 0.42 - low * 0.55, 0.2));
  return smin(side, back, 0.12);
}

/** Hanging ropes around the head from temple to temple. */
float ropes(vec3 p, float gap, float thick, float low) {
  float a = atan(p.x, -p.z);
  float id = clamp(floor(a / gap + 0.5), -floor(2.35 / gap), floor(2.35 / gap));
  a -= id * gap;
  float r = length(p.xz);
  float far = 0.40 + 0.06 * smoothstep(0.0, -0.5, p.y) + hash(vec3(id, 3.0, uHair.w)) * 0.05;
  float end = low + (hash(vec3(id, 9.0, uHair.w)) - 0.5) * 0.18;
  vec3 b = vec3(sin(a) * r, p.y - clamp(p.y, end, 0.16), cos(a) * r - far);
  return length(b) - thick * (1.0 + 0.16 * sin(p.y * 58.0 + id));
}

float hair(vec3 p) {
  int style = int(uHair.x + 0.5);
  float size = uHair.y, low = uHair.z;
  vec3 q = vec3(abs(p.x), p.yz);
  if (style == 0) return 9.0;
  if (style == 1) return trimmed(cap(p, 0.012) - noise(p * 90.0) * 0.006, p, 0.02);
  if (style == 2) {
    float top = smoothstep(0.05, 0.42, p.y);
    float d = cap(p, 0.03 + 0.05 * size * top) - strands(p, vec3(7.0, 30.0, 24.0)) * 0.03 * (0.4 + top) - 0.035 * size * top * smoothstep(-0.12, -0.02, p.x);
    return trimmed(d, p, 0.03);
  }
  if (style == 3) {
    float top = 0.47 + size * 0.13;
    float block = ell(p - vec3(0.0, 0.2, -0.05), vec3(0.355 * uSkull.x, 0.62, 0.42 * uSkull.y));
    block = smax(smax(block, p.y - top - p.z * 0.06, 0.05), 0.14 - p.y, 0.03) - noise(p * 60.0) * 0.012;
    return smin(trimmed(cap(p, 0.012) - noise(p * 90.0) * 0.006, p, 0.02), smax(block, -faceOpening(p), 0.02), 0.03);
  }
  if (style == 4 || style == 17) {
    float r = 0.42 + size * 0.14;
    float d = ell(p - vec3(0.0, 0.14, -0.17), vec3(r, r * 0.94, r * 0.93)) - lumps(p * (style == 4 ? 12.0 : 8.0)) * 0.05 - noise(p * 34.0) * 0.022;
    float sides = style == 17 ? ell(vec3(abs(p.x), p.yz) - vec3(0.3, -0.2, -0.1), vec3(0.16, 0.28, 0.2)) - lumps(p * 8.0) * 0.06 : 9.0;
    return smax(smin(d, sides, 0.1), -ell(p - vec3(0.0, -0.13, 0.44), vec3(0.31 * uSkull.x, 0.4, 0.5)), 0.035);
  }
  if (style == 5) return trimmed(cap(p, 0.05 + 0.035 * size * smoothstep(0.0, 0.4, p.y)) - lumps(p * 13.0) * 0.05, p, 0.03);
  if (style == 6 || style == 7 || style == 8) {
    float curl = style == 7 ? 1.0 : 0.0;
    vec3 w = p + curl * vec3(sin(p.y * 17.0 + uHair.w) * 0.025, 0.0, cos(p.y * 15.0) * 0.02);
    float d = smin(trimmed(cap(w, 0.045 + 0.05 * size), w, 0.03), hanging(w, low, 0.09 + 0.05 * size, 0.03 + 0.07 * size), 0.08);
    d -= strands(w, vec3(26.0, 2.6, 26.0)) * 0.035 + curl * lumps(w * 7.0) * 0.045;
    return smax(d, -ell(p - vec3(0.0, -0.16, 0.46), vec3(0.262 * uSkull.x, 0.42, 0.4)), 0.03);
  }
  if (style == 9) {
    vec3 b = p - vec3(0.0, 0.53 + size * 0.03, -0.16);
    float bun = length(b) - 0.13 - size * 0.05 - strands(b.yxz, vec3(18.0, 5.0, 18.0)) * 0.03;
    return smin(trimmed(cap(p, 0.028) - strands(p, vec3(26.0, 5.0, 26.0)) * 0.018, p, 0.02), bun, 0.05);
  }
  if (style == 10) {
    float s = uHair.w > 0.5 ? 1.0 : -1.0;
    vec3 t = vec3(p.x * s, p.yz);
    float tail = smin(limb(t, vec3(0.02, 0.4, -0.42), vec3(0.26, 0.47, -0.5), 0.045, 0.085), limb(t, vec3(0.26, 0.47, -0.5), vec3(0.42, 0.22, -0.42), 0.085, 0.1), 0.06);
    tail = smin(tail, limb(t, vec3(0.42, 0.22, -0.42), vec3(0.45, low, -0.28), 0.1, 0.035), 0.06) - strands(t, vec3(24.0, 6.0, 24.0)) * 0.035 * size;
    return min(trimmed(cap(p, 0.03) - strands(p, vec3(8.0, 28.0, 20.0)) * 0.02, p, 0.02), tail);
  }
  if (style == 11) {
    float puff = length(q - vec3(0.36, 0.38, -0.12)) - 0.17 - size * 0.06 - lumps(p * 14.0) * 0.05;
    return min(trimmed(cap(p, 0.022) - strands(p, vec3(28.0, 5.0, 10.0)) * 0.014, p, 0.02), puff);
  }
  if (style == 12) return min(trimmed(cap(p, 0.03) - 0.014 * sin(atan(p.x, p.y + 0.2) * 30.0), p, 0.02), ropes(p, 0.2, 0.034, low));
  if (style == 13) return min(trimmed(cap(p, 0.045) - lumps(p * 10.0) * 0.03, p, 0.03), ropes(p, 0.27, 0.052, low) - noise(p * 30.0) * 0.012);
  if (style == 14) {
    float d = trimmed(cap(p, 0.05 + 0.05 * size * smoothstep(0.1, 0.4, p.y)) - strands(p, vec3(18.0, 9.0, 18.0)) * 0.05, p, 0.03);
    return smin(d, ell(p - vec3(0.0, low * 0.5 - 0.1, -0.26), vec3(0.34, 0.3 - low * 0.4, 0.15)) - strands(p, vec3(24.0, 4.0, 24.0)) * 0.04, 0.06);
  }
  if (style == 15) {
    float wing = ell(vec3(q.x, p.yz) - vec3(0.2, 0.2, 0.25), vec3(0.15, 0.2, 0.15));
    float d = smin(trimmed(cap(p, 0.05 + 0.03 * size), p, 0.03), wing, 0.06) - strands(p, vec3(26.0, 5.0, 14.0)) * 0.03;
    return smax(d, -ell(p - vec3(0.0, -0.1, 0.5), vec3(0.2, 0.3, 0.34)), 0.03);
  }
  if (style == 16) {
    float up = smoothstep(0.12, 0.42, p.y);
    vec3 way = normalize(p - vec3(0.0, -0.1, -0.05));
    return trimmed(cap(p, 0.03) - pow(lumps(way * 6.5 + uHair.w * 5.0), 2.0) * 0.2 * size * up, p, 0.02) * 0.6;
  }
  if (style == 18) return smax(smax(trimmed(cap(p, 0.04) - strands(p, vec3(20.0, 9.0, 20.0)) * 0.03, p, 0.03), p.y - 0.2, 0.04), p.z - 0.1, 0.05);
  if (style == 19) return min(trimmed(cap(p, 0.02) - 0.02 * sin(p.x * 66.0), p, 0.02), max(ropes(p, 0.24, 0.028, low), p.z + 0.1));
  float plait = limb(q, vec3(0.34, -0.02, -0.12), vec3(0.47, low, 0.1), 0.075, 0.04) - 0.016 * sin(p.y * 44.0);
  return min(trimmed(cap(p, 0.032) - strands(p, vec3(9.0, 22.0, 20.0)) * 0.02, p, 0.02), plait);
}`;
