/** Puts face, hair, hat and neck together. The room's origin is the pin where the neck meets the collar, one unit is chin to crown. */
export const HEAD = /* glsl */ `
uniform mat3 uHead;   // from the room into the head
uniform vec3 uSocket; // where the skull sits, in the room
uniform vec3 uTone;   // skin, hair, hat
uniform vec4 uAge;    // lines in the face, grey at the temples, freckles, blush

const vec3 SOCKET = vec3(0.0, -0.25, -0.08);
vec3 toHead(vec3 room) { return uHead * (room - uSocket) + SOCKET; }

float throat(vec3 room) {
  float d = limb(room, vec3(0.0, -0.34, -0.06), uSocket + vec3(0.0, 0.04, -0.02), 0.215 * uFeatures.w, 0.172 * uFeatures.w);
  vec3 side = vec3(abs(room.x), room.yz);
  return smin(d, limb(side, vec3(0.05, -0.04, 0.09), uSocket + vec3(0.17, 0.02, 0.0), 0.03, 0.026), 0.06);
}
/** Shoulders nobody sees: they hide the lower end of the neck and whatever hair falls behind the back. */
float shoulders(vec3 room) {
  vec3 q = vec3(abs(room.x), room.yz);
  float d = limb(q, vec3(0.14, -0.26, -0.06), vec3(0.62, -0.38, -0.05), 0.2, 0.2);
  d = smin(d, ell(room - vec3(0.0, -0.78, 0.0), vec3(0.6, 0.7, 0.36)), 0.12);
  return d;
}
float beardOver(vec3 p, float bare) {
  if (uWear.x < 0.05) return 9.0;
  float grown = bearded(p);
  float thick = grown * (0.014 + uWear.x * 0.05) * (0.7 + 0.7 * smoothstep(-0.25, -0.45, p.y));
  return bare - thick + strands(p, vec3(38.0, 16.0, 30.0)) * 0.02 * uWear.x * grown + smoothstep(0.3, 0.0, grown) * 0.012;
}

vec2 scene(vec3 room) {
  vec3 p = toHead(room);
  float bare = skull(p);
  vec2 best = vec2(smin(bare, throat(room), 0.05), SKIN);
  if (bare < 0.45) {
    best = nearer(best, vec2(smax(hair(p), -under(p), 0.02), HAIR));
    best = nearer(best, vec2(beardOver(p, bare), HAIR));
    best = nearer(best, vec2(teeth(p), WHITE));
    best = wearing(p, best);
    best = nearer(best, hat(p));
  } else best.x = min(best.x, bare - 0.4);
  return nearer(best, vec2(shoulders(room), NOBODY));
}
float caster(vec3 room) { return scene(room).x; }

float drawn(vec3 room, float material) {
  vec3 p = toHead(room);
  if (material == SKIN) {
    float tone = mix(0.2, 0.64, (uTone.x - 0.27) / 0.46) * makeup(p);
    float shaved = uWear.x > 0.0 && uWear.x < 0.05 ? bearded(p) * 0.3 : 0.0;
    float lines = smoothstep(0.55, 0.95, crest(vec3(p.x * 5.0, p.y * 24.0, 3.0))) * smoothstep(0.1, 0.24, p.y) * smoothstep(0.1, 0.3, p.z);
    float fold = smoothstep(0.02, 0.0, abs(length((vec2(abs(p.x), p.y) - vec2(0.0, -0.24)) * vec2(1.0, 0.85)) - 0.155)) * step(p.y, -0.13) * step(-0.27, p.y) * smoothstep(0.2, 0.3, p.z);
    return tone * (1.0 - shaved) * (1.0 - uAge.x * (lines * 0.35 + fold * 0.4));
  }
  if (material == HAIR) {
    float grey = uAge.y * smoothstep(0.25, -0.2, p.y - p.z * 0.4) * (0.6 + 0.4 * noise(p * 30.0));
    return mix(uTone.y * uTone.y * 1.3 * (0.6 + 0.8 * strands(p, vec3(30.0, 8.0, 30.0))), 0.6, clamp(grey, 0.0, 1.0));
  }
  if (material == WHITE) return 0.9;
  if (material == BLACK) return 0.03;
  float seam = int(uHat.x + 0.5) <= 2 ? 1.0 - 0.45 * smoothstep(0.012, 0.004, abs(p.x)) * step(0.2, p.y) : 1.0;
  float print = int(uHat.x + 0.5) == 10 ? 1.0 - 0.75 * step(0.62, noise(p * 24.0)) : 1.0;
  return uTone.z * seam * print;
}
float coloured(vec3 room, float material) { return material == TRIM ? 1.0 : 0.0; }`;
