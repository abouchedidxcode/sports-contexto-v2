import { BODY_SKIN } from "../../print/table";

/** Things in hands. `uProp`: kind, which hand, turn. */
export const PROPS = ["none", "cup", "camera", "finger", "towel", "programme"] as const;
export type Prop = (typeof PROPS)[number];

/** Puts trunk, clothes, arms, hands and props together. The neck and head are left open for the head's own picture, but they throw their shadow. */
export const BODY = /* glsl */ `
uniform vec4 uProp;
uniform vec3 uCrown; // middle of the head that belongs here

vec2 held(vec3 p) {
  int kind = int(uProp.x + 0.5);
  if (kind == 0) return vec2(9.0, WHITE);
  int which = int(uProp.y + 0.5), at = 9 + which * 2;
  vec3 wrist = uAllJoints[5 + which * 3].xyz, y = uAllJoints[at].xyz, z = uAllJoints[at + 1].xyz;
  vec3 x = cross(y, z) * (which == 0 ? 1.0 : -1.0);
  vec3 grip = wrist + y * 0.075 + z * 0.035;
  if (kind == 1) {
    vec3 q = p - grip - vec3(0.0, 0.02, 0.0);
    float r = 0.04 + q.y * 0.13;
    float cup = max(length(q.xz) - r, abs(q.y) - 0.085) * 0.9;
    return vec2(min(cup, max(length(q.xz) - r - 0.005, abs(q.y - 0.085) - 0.006)), abs(q.y + 0.01) < 0.035 ? CLOTH : WHITE);
  }
  if (kind == 2) {
    vec3 q = p - uCrown - vec3(0.02, 0.0, 0.215);
    float d = box(q, vec3(0.085, 0.052, 0.034), 0.012);
    d = min(d, box(q - vec3(-0.03, 0.062, 0.0), vec3(0.03, 0.02, 0.024), 0.008));
    vec3 l = q - vec3(0.012, -0.004, 0.05);
    d = min(d, max(length(l.xy) - 0.036, abs(l.z) - 0.036));
    float glass = max(length(l.xy) - 0.027, abs(l.z - 0.032) - 0.006), flash = box(q - vec3(-0.03, 0.064, 0.02), vec3(0.022, 0.012, 0.008), 0.003);
    return nearer(vec2(min(d, glass), BLACK), vec2(flash, WHITE));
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
}

/** The hole where the head goes. A little smaller than any head, so nothing shows between them. */
float nobody(vec3 p) {
  vec3 q = p - uCrown;
  float d = smin(ell(q - vec3(0.0, 0.03, -0.015), vec3(0.104, 0.13, 0.13)), ell(q - vec3(0.0, -0.055, 0.03), vec3(0.082, 0.112, 0.092)), 0.04);
  return min(d, limb(p, mix(CHEST, NECK, 0.7), mix(NECK, uCrown, 0.5), 0.052, 0.05));
}

vec2 scene(vec3 p) {
  vec2 best = dressed(p);
  best = nearer(best, vec2(min(bareArm(p, 3), bareArm(p, 6)), SKIN));
  best = nearer(best, vec2(min(hand(p, 0), hand(p, 1)), SKIN));
  best = nearer(best, vec2(legs(p), DARK));
  best = nearer(best, held(p));
  return nearer(best, vec2(nobody(p), NOBODY));
}
float caster(vec3 p) { return min(scene(p).x, ell(p - uCrown, vec3(0.118, 0.17, 0.135))); }

float drawn(vec3 p, float material) {
  if (material == SKIN) return ${BODY_SKIN.toFixed(2)};
  if (material == WHITE) return 0.86;
  if (material == BLACK) return 0.03;
  if (material == TRIM) return 0.84;
  if (material == DARK) return uArms.w * (0.8 + 0.4 * noise(p * 60.0));
  if (material == INNER) return uPattern.z;
  weave(p);
  return abs(printed());
}
/** Stripes that keep their own tone are not coloured cloth. */
float coloured(vec3 p, float material) {
  if (material != CLOTH) return 0.0;
  weave(p);
  return printed() > 0.0 ? 1.0 : 0.0;
}`;
