import { patchIndex } from "../solid/patches";

export const NAMES = `#define JERSEY ${patchIndex("jersey")}\n#define SHORTS_L ${patchIndex("shortsL")}\n#define SHORTS_R ${patchIndex("shortsR")}`;

/** Where the scissors of the tailor went: distance in metres to the nearest cut edge of the jersey or the hem, positive on the cloth. */
export const TAILOR = /* glsl */ `
${NAMES}
uniform mat4 uChest;      // figure space to chest space
uniform vec4 uNeck;       // half width, lowest point front, lowest point back, roundness
uniform float uNeckTop;   // height at which the opening is as wide as the neck
uniform vec4 uArmhole;    // strap edge, bottom, half width, height of the middle above the bottom
uniform vec4 uShorts;     // length, notch depth, notch width, spare
float edgeOf(vec3 at, float along, vec2 turn, int patchId, out vec3 q) {
  q = (uChest * vec4(at, 1.0)).xyz;
  if (patchId == JERSEY) {
    float x = abs(q.x);
    float low = mix(uNeck.z, uNeck.y, smoothstep(-0.03, 0.03, q.z));
    float share = x / uNeck.x;
    float tall = max(uNeckTop - low, 0.02);
    float power = uNeck.w;
    float line = low + tall * pow(share, power);
    float steep = tall * power * pow(max(share, 1e-3), power - 1.0) / uNeck.x;
    float neck = (line - q.y) / sqrt(1.0 + steep * steep);
    vec2 hole = vec2(max(uArmhole.x + uArmhole.z - x, 0.0) / uArmhole.z, max(uArmhole.y + uArmhole.w - q.y, 0.0) / uArmhole.w);
    float power2 = 2.3;
    float f = pow(pow(hole.x, power2) + pow(hole.y, power2), 1.0 / power2);
    float arm = (f - 1.0) * mix(uArmhole.z, uArmhole.w, clamp(hole.y / max(hole.x + hole.y, 1e-3), 0.0, 1.0));
    return min(neck, arm);
  }
  float outer = patchId == SHORTS_L ? turn.x : -turn.x;
  float angle = acos(clamp(outer, -1.0, 1.0));
  float notch = uShorts.y * smoothstep(uShorts.z, 0.0, angle);
  return (1.0 - along) * uShorts.x - notch;
}`;

/** Skin that lies well under the shirt or up inside the trousers is not there at all, so it can never poke through the cloth. */
export const COVERED = /* glsl */ `
${TAILOR}
uniform float uHemAt; // hem of the shorts along the thigh
bool covered(vec3 at, float along, int patchId) {
  if (patchId >= ${patchIndex("legL")} && patchId <= ${patchIndex("legR")}) return along < uHemAt - 0.26;
  if (patchId > ${patchIndex("armR")} || (patchId >= ${patchIndex("armL")} && along > 0.16)) return false;
  vec3 q;
  return edgeOf(at, 0.0, vec2(1.0, 0.0), JERSEY, q) > 0.04;
}`;
