/** What people wore to a game in the 1990s. No words, no numbers, no marks. CLOTH takes any colour in the game, the rest stays black and white. */
export const GARMENTS = ["tee", "sweat", "tank", "hoodie", "open", "shirt", "puffer", "vest", "roll", "bib", "blazer", "zip"] as const;
export type Garment = (typeof GARMENTS)[number];
export const PATTERNS = ["plain", "stripes", "band", "pinstripe", "plaid", "chevron", "raglan", "argyle", "shapes", "block", "piping", "braid", "dots"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const CLOTHES = /* glsl */ `
uniform vec4 uGarment; // kind, sleeve length (0 none, 0.5 elbow, 1 wrist), looseness, seed
uniform vec4 uPattern; // kind, scale, second tone, first tone

/** Where on the cloth we are: around, along, and which part. 0 trunk, 1 and 2 sleeves. */
vec3 gWeave;

/** Soft hanging cloth: long folds that run down and inward from the shoulders, small ones across the waist. */
float folds(vec3 p, float seed) {
  float slack = uGarment.z, side = clamp(p.x * 9.0, -1.0, 1.0);
  float big = crest(vec3(p.x * 7.0 + p.y * 1.8 * side, p.y * 2.6 - side * p.x * 2.6, p.z * 5.0) + seed * 11.0);
  float small = crest(vec3(p.x * 6.0 - p.y * 5.0, p.y * 11.0 + p.x * 3.0, p.z * 6.0) + seed * 7.0);
  big = big * big * (3.0 - 2.0 * big);
  small = small * small * (3.0 - 2.0 * small);
  return (big * 0.021 + small * 0.013 * smoothstep(0.16, -0.12, p.y)) * (0.45 + slack);
}

float sleeve(vec3 p, int first, float far) {
  vec3 s = uAllJoints[first].xyz, e = uAllJoints[first + 1].xyz, h = uAllJoints[first + 2].xyz;
  float slack = uGarment.z, k = uArms.x;
  float t1 = along(p, s, e), t2 = along(p, e, h);
  float d = limb(p, s, e, 0.074 * k + slack * 0.018, 0.058 * k + slack * 0.022);
  if (far <= 0.5) {
    vec3 way = normalize(e - s);
    d = limb(p, s, e, 0.076 * k + slack * 0.02, 0.066 * k + slack * 0.034);
    d = smax(d, dot(p - mix(s, e, far * 2.0), way), 0.012);
    return d - crest(vec3(t1 * 6.0, p.x * 9.0, p.z * 9.0) + uGarment.w * 5.0) * 0.007;
  }
  vec3 end = mix(e, h, (far - 0.5) * 2.0);
  float low = limb(p, e, end, 0.056 * k + slack * 0.024, 0.04 + slack * 0.02);
  float near = smoothstep(0.16, 0.0, length(p - e));
  d = smin(d, low, 0.025) - near * 0.009 * sin((t1 + t2) * 34.0 + noise(p * 14.0) * 5.0) - crest(p * 13.0 + uGarment.w * 5.0) * 0.007 * (0.5 + slack);
  float cuff = max(length(p - end) - 0.05, -dot(p - end, normalize(h - e)) - 0.03);
  return smin(d, cuff + 0.004 * sin(atan(p.x - end.x, p.z - end.z) * 16.0), 0.012);
}

/** Everything worn above the belt. */
vec2 dressed(vec3 p) {
  int kind = int(uGarment.x + 0.5);
  vec3 c = toChest(p);
  vec3 q = vec3(abs(c.x), c.yz);
  float slack = uGarment.z, body = trunk(p);
  if (body > 0.2) {
    float arms = min(min(length(p - uAllJoints[4].xyz), length(p - uAllJoints[7].xyz)), min(length(p - uAllJoints[5].xyz), length(p - uAllJoints[8].xyz))) - 0.36;
    if (arms > 0.05) return vec2(min(body - 0.12, arms), CLOTH);
  }
  float cloth = body - 0.012 - slack * 0.022 - folds(c, uGarment.w);
  vec2 best = vec2(9.0, CLOTH);
  float neckline = 9.0;
  if (kind == 2) {
    float hole = ell(q - vec3(0.21 * uBuild.x, 0.12, 0.0), vec3(0.088, 0.17, 0.4));
    float dip = ell(c - vec3(0.0, 0.24, 0.08), vec3(0.1, 0.15, 0.26));
    best = vec2(body, SKIN);
    return nearer(best, vec2(smax(smax(cloth, -hole, 0.012), -dip, 0.012), CLOTH));
  }
  float far = uGarment.y;
  float left = sleeve(p, 3, far), right = sleeve(p, 6, far);
  float arms = min(left, right);
  bool outer = kind == 7;
  if (outer) {
    float quilt = 0.02 * sqrt(abs(sin(c.y * 30.0)));
    float vest = smax(min(cloth, body - 0.02) - 0.014 - quilt, -ell(q - vec3(0.24 * uBuild.x, 0.1, 0.0), vec3(0.085, 0.2, 0.4)), 0.015);
    best = nearer(vec2(min(arms, cloth), INNER), vec2(smax(vest, 0.012 - abs(c.x) - max(c.y, 0.0) * 0.28, 0.006), CLOTH));
    return nearer(best, vec2(ring(c - vec3(0.0, 0.215, -0.012), 0.078, 0.022), CLOTH));
  }
  if (kind == 6) {
    cloth = body - 0.032 - 0.022 * sqrt(abs(sin(c.y * 27.0)));
    float t = min(along(p, uAllJoints[3].xyz, uAllJoints[4].xyz) + along(p, uAllJoints[4].xyz, uAllJoints[5].xyz), 9.0);
    float t6 = along(p, uAllJoints[6].xyz, uAllJoints[7].xyz) + along(p, uAllJoints[7].xyz, uAllJoints[8].xyz);
    arms = min(left - 0.018 * sqrt(abs(sin(t * 12.0))), right - 0.018 * sqrt(abs(sin(t6 * 12.0)))) - 0.012;
  }
  best = vec2(smin(cloth, arms, 0.028), CLOTH);
  if (kind == 4 || kind == 10) {
    float gap = kind == 4 ? 0.055 + 0.03 * smoothstep(0.0, -0.3, c.y) : 0.018 + max(c.y + 0.03, 0.0) * 0.36;
    float jacket = max(cloth - 0.014, -max(abs(c.x + 0.01) - gap, 0.02 - c.z));
    float lapel = max(abs(cloth - 0.022) - 0.007, max(abs(q.x - gap - 0.028 - max(c.y, 0.0) * 0.1) - 0.03, max(-0.1 - c.y, 0.02 - c.z)));
    best = nearer(vec2(body - 0.012 - folds(c, 0.4) * 0.6, INNER), vec2(smin(jacket, arms, 0.02), CLOTH));
    best = nearer(best, vec2(lapel, CLOTH));
    return nearer(best, vec2(ring(c - vec3(0.0, 0.205, -0.006), 0.07, 0.011), INNER));
  }
  if (kind == 0 || kind == 1 || kind == 9) best = nearer(best, vec2(ring(c - vec3(0.0, 0.198 - c.z * 0.32, 0.0), 0.076, 0.013), kind == 1 ? CLOTH : INNER));
  if (kind == 8) best = nearer(best, vec2(max(abs(length(c.xz + vec2(0.0, 0.014)) - 0.066 + 0.004 * sin(c.y * 90.0)) - 0.014, abs(c.y - 0.235) - 0.045), CLOTH));
  if (kind == 3) {
    float hood = ell(c - vec3(0.0, 0.175, -0.095), vec3(0.155, 0.095, 0.105)) - crest(c * 9.0 + uGarment.w) * 0.012;
    hood = smin(hood, limb(q, vec3(0.1, 0.18, -0.02), vec3(0.03, 0.12, 0.125), 0.03, 0.022), 0.04);
    best = vec2(smin(best.x, smax(hood, -limb(c, vec3(0.0, 0.1, 0.0), vec3(0.0, 0.34, 0.03), 0.062, 0.085), 0.01), 0.012), CLOTH);
    best = nearer(best, vec2(max(limb(q, vec3(0.035, 0.12, 0.148), vec3(0.04, -0.02, 0.15 * uBuild.y + 0.012), 0.005, 0.005), body - 0.06), WHITE));
  }
  if (kind == 5 || kind == 11) {
    float flap = max(abs(limb(q, vec3(0.012, 0.165, 0.105), vec3(0.085, 0.215, 0.0), 0.034, 0.03)) - 0.006, c.y - 0.235);
    if (kind == 11) flap = max(abs(length(c.xz) - 0.074) - 0.012, abs(c.y - 0.222) - 0.034);
    best = nearer(best, vec2(flap, kind == 11 ? CLOTH : uPattern.x > 0.5 && uPattern.x < 2.5 ? WHITE : CLOTH));
    best.x = max(best.x, 0.0045 - max(abs(c.x), max(best.x, 0.05 - c.z)));
  }
  if (kind == 9) {
    float over = min(cloth, body - 0.012) - 0.012;
    float bib = max(over, max(max(q.x - 0.115, c.y - 0.06), 0.0 - c.z));
    bib = min(bib, max(over - 0.004, max(abs(q.x - 0.1) - 0.022, -0.02 - c.y)));
    best = nearer(best, vec2(min(bib, max(over, c.y + 0.16)), DARK));
  }
  return best;
}

/** Sets where on the cloth a point lies. */
void weave(vec3 p) {
  float left = bareArm(p, 3), right = bareArm(p, 6), body = trunk(p);
  vec3 c = toChest(p);
  if (min(left, right) + 0.012 < body) {
    int first = left < right ? 3 : 6;
    vec3 s = uAllJoints[first].xyz, e = uAllJoints[first + 1].xyz, h = uAllJoints[first + 2].xyz;
    gWeave = vec3(atan(p.x - mix(s.x, e.x, 0.5), p.z - mix(s.z, e.z, 0.5)) * 0.07, -(along(p, s, e) + along(p, e, h)) * 0.27, left < right ? 1.0 : 2.0);
  } else gWeave = vec3(c.xy, 0.0);
}

/** Tone of the cloth from its print. Negative means: not the coloured cloth, but this plain tone. */
float printed() {
  int kind = int(uPattern.x + 0.5);
  float size = uPattern.y, second = -uPattern.z, first = uPattern.w;
  vec2 at = gWeave.xy;
  bool arm = gWeave.z > 0.5;
  if (kind == 1) return fract(at.y / size) < 0.5 ? first : second;
  if (kind == 2) return !arm && abs(at.y - 0.03) < size ? second : first;
  if (kind == 3) return fract(at.x / size) < 0.24 ? second : first;
  if (kind == 4) { float a = step(0.5, fract(at.x / size)) + step(0.5, fract(at.y / size)); return a > 1.5 ? first : a > 0.5 ? first * 0.5 : first * 0.16; }
  if (kind == 5) return !arm && at.y > 0.02 - abs(at.x) * 0.7 ? (at.y < 0.07 - abs(at.x) * 0.7 ? second : first) : (arm ? second : first * 0.35);
  if (kind == 6) return arm || abs(at.x) > 0.17 - (at.y - 0.02) * 0.45 ? second : first;
  if (kind == 7) { vec2 d = vec2(at.x + at.y * 0.62, at.x - at.y * 0.62) / size; vec2 f = fract(d); return arm ? first : mod(floor(d.x) + floor(d.y), 2.0) < 0.5 ? second : first * (min(f.x, f.y) < 0.09 ? 0.2 : 1.0); }
  if (kind == 8) { vec2 cell = floor(at / size), f = fract(at / size) - 0.5; float r = hash(vec3(cell, uGarment.w * 9.0)); f = spin(r * 6.0) * f; return r < 0.3 ? (length(f) < 0.32 ? second : first) : r < 0.62 ? (max(abs(f.x) * 0.9 + f.y * 0.5, -f.y) < 0.2 ? first * 0.12 : first) : r < 0.8 ? (abs(f.y + 0.1 * sin(f.x * 18.0)) < 0.09 ? second : first) : first; }
  if (kind == 9) return !arm && at.y < -0.02 + at.x * 0.35 || arm && at.y < -0.2 ? second : first;
  if (kind == 10) return arm ? (abs(at.x) < 0.02 ? second : first) : (abs(abs(at.x) - 0.16) < 0.012 ? second : first);
  if (kind == 12) { vec2 f = at / size; f.x += mod(floor(f.y), 2.0) * 0.5; return length(fract(f) - 0.5) < 0.27 ? second : first; }
  /* A band jacket: bars of braid from button to button, a white belt over the shoulder, white cuffs. */
  if (kind == 11) {
    if (arm) return at.y < -0.47 ? second : first;
    float bars = abs(fract(at.y / size) - 0.5) < 0.17 && abs(at.x) < 0.075 + at.y * 0.3 ? 1.0 : 0.0;
    float knob = length(vec2(abs(at.x) - 0.085 - at.y * 0.3, (fract(at.y / size) - 0.5) * size)) < 0.016 ? 1.0 : 0.0;
    return max(bars, knob) > 0.5 || abs(at.x * 0.8 + at.y * 0.6 - 0.02) < 0.026 ? second : first;
  }
  return first;
}`;
