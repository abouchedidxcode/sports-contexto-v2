import { BODY_SKIN } from "../../print/table";

/** Puts trunk, clothes, arms, hands and props together. The neck and head are left open for the head's own picture, but they throw their shadow. */
export const BODY = /* glsl */ `
uniform float uShow; // 0 somebody on a bench, 1 only what is above the belt, 2 only what is below it, 3 only a thing

/** The hole where the head goes. A little smaller than any head, so nothing shows between them. */
float nobody(vec3 p) {
  vec3 q = p - uCrown;
  float d = smin(ell(q - vec3(0.0, 0.03, -0.015), vec3(0.104, 0.13, 0.13)), ell(q - vec3(0.0, -0.055, 0.03), vec3(0.082, 0.112, 0.092)), 0.04);
  return min(d, limb(p, mix(CHEST, NECK, 0.7), mix(NECK, uCrown, 0.5), 0.052, 0.05));
}
vec2 below(vec3 p) { return nearer(legs(p), shoes(p)); }
vec2 above(vec3 p) {
  vec2 best = dressed(p);
  float arms = min(bareArm(p, 3), bareArm(p, 6));
  /* Shirts hang over the belt and end there. */
  if (uShow > 0.5) best.x = max(best.x, min(0.255 + 0.012 * sin(p.x * 17.0) - p.y, arms - 0.06));
  best = nearer(best, vec2(arms, SKIN));
  best = nearer(best, vec2(min(hand(p, 0), hand(p, 1)), SKIN));
  return nearer(best, held(p));
}

vec2 scene(vec3 p) {
  if (uShow > 2.5) return held(p);
  if (uShow > 1.5) return below(p);
  vec2 best = above(p);
  if (uShow < 0.5) best = nearer(best, below(p));
  return nearer(best, vec2(nobody(p), NOBODY));
}
float caster(vec3 p) {
  if (uShow > 2.5) return held(p).x;
  float body = min(above(p).x, min(nobody(p), ell(p - uCrown, vec3(0.118, 0.17, 0.135))));
  return uShow > 0.5 && uShow < 1.5 ? body : min(body, below(p).x);
}

float drawn(vec3 p, float material) {
  if (material == SKIN) return ${BODY_SKIN.toFixed(2)};
  if (material == GLOW) return 1.0;
  if (material == WHITE || material == TRIM || material == BLACK) {
    float own = held(p).x;
    return (material == BLACK ? 0.03 : 0.85) * (own < 0.01 ? gMark : 1.0);
  }
  if (material == DARK) {
    if (uShow > 0.5 && uAllLegs[2].w > 2.5) { gWeave = vec3(atan(p.x - PELVIS.x, p.z - PELVIS.z) * 0.24, p.y, 0.0); return abs(printed()); }
    return mix(uArms.w * (0.8 + 0.4 * noise(p * 60.0)), 0.75, striped(p));
  }
  if (material == INNER) return uPattern.z;
  weave(p);
  return abs(printed());
}
/** What somebody brought must be seen, whichever way it is turned. */
float least(float material) { return material == GLOW ? 1.0 : uShow > 0.5 && material == TRIM ? 0.34 : 0.0; }
/** Stripes that keep their own tone are not coloured cloth. People with something special in their hands are black and white, only the thing is coloured. */
float coloured(vec3 p, float material) {
  if (material == GLOW) return 1.0;
  if (material != CLOTH || uShow > 0.5) return 0.0;
  weave(p);
  return printed() > 0.0 ? 1.0 : 0.0;
}`;
