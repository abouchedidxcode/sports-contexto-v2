/**
 * A head without hair, one unit from chin to crown, looking along +z, its middle at the origin.
 * Nobody in particular: skull, jaw, cheekbones, brow, sockets, nose, lips, ears, all from a few numbers.
 */
export const FACE = /* glsl */ `
uniform vec4 uSkull;    // width, depth, jaw width, chin length
uniform vec4 uFeatures; // nose, brow, mouth open, neck
uniform vec4 uAge;      // lines in the face, grey at the temples, how close the camera is
uniform vec4 uWear;     // beard, moustache, glasses, earrings
uniform float uSmile;

const vec3 CROWN = vec3(0.0, 0.11, -0.05);
vec3 crownSize() { return vec3(0.35 * uSkull.x, 0.385, 0.43 * uSkull.y); }

/** The jaw drops when somebody shouts. */
vec3 dropJaw(vec3 p) { p.y += uFeatures.z * 0.085 * smoothstep(-0.25, -0.42, p.y) * smoothstep(-0.12, 0.16, p.z); return p; }
/** The line between the lips, corners up in a smile. */
float lipLine(float x) { return -0.262 + uSmile * x * x * 3.0; }

float skull(vec3 at) {
  vec3 p = dropJaw(at);
  vec3 q = vec3(abs(p.x), p.yz);
  float w = uSkull.x, j = uSkull.z, c = uSkull.w, open = uFeatures.z;
  float d = ell(p - CROWN, crownSize());
  d = smin(d, ell(p - vec3(0.0, -0.13, 0.08), vec3(0.285 * j * w, 0.35, 0.285)), 0.13);
  d = smin(d, ell(q - vec3(0.17 * w, -0.09, 0.235), vec3(0.1, 0.085, 0.085)), 0.11);
  d = smin(d, limb(q, vec3(0.215 * j * w, -0.24, 0.0), vec3(0.07, -0.385 * c, 0.21), 0.09, 0.085), 0.12);
  d = smin(d, ell(p - vec3(0.0, -0.405 * c, 0.245), vec3(0.11 * j, 0.075, 0.075)), 0.08);
  d = smin(d, limb(q, vec3(0.0, 0.085, 0.355), vec3(0.18 * w, 0.08, 0.285), 0.04 * uFeatures.y, 0.038 * uFeatures.y), 0.06);
  d = smax(d, -ell(q - vec3(0.148 * w, -0.005, 0.43), vec3(0.088, 0.055, 0.112)), 0.05);
  d = smin(d, ell(q - vec3(0.14 * w, -0.008, 0.302), vec3(0.052, 0.04, 0.045)), 0.02);
  d = smin(d, ell(q - vec3(0.165 * w, -0.135 + uSmile * 0.02, 0.285), vec3(0.075, 0.06, 0.05)) + (1.0 - uSmile) * 0.02, 0.06);
  float nose = limb(p, vec3(0.0, 0.04, 0.355), vec3(0.0, -0.13, 0.402 + 0.022 * uFeatures.x), 0.026, 0.044 * uFeatures.x);
  nose = smin(nose, length(q - vec3(0.048 * uFeatures.x, -0.145, 0.375)) - 0.034 * uFeatures.x, 0.035);
  d = smin(d, nose, 0.035);
  float line = lipLine(min(q.x, 0.12)), wide = 0.088 + uSmile * 0.018 + open * 0.012;
  d = smin(d, ell(at - vec3(0.0, line + 0.02, 0.352), vec3(wide, 0.024, 0.045)), 0.03);
  d = smin(d, ell(at - vec3(0.0, line - 0.026 - open * 0.105, 0.346 - open * 0.02), vec3(wide * 0.86, 0.028, 0.045)), 0.03);
  d = smax(d, -ell(at - vec3(0.0, line - open * 0.05, 0.42), vec3(wide * 0.92 + open * 0.02, 0.006 + open * 0.066, 0.15)), 0.012);
  float ear = ell(q - vec3(0.355 * w, -0.035, -0.035), vec3(0.034, 0.082, 0.052));
  ear = smax(ear, -ell(q - vec3(0.392 * w, -0.03, -0.015), vec3(0.024, 0.052, 0.03)), 0.015);
  return smin(d, ear, 0.02);
}

/** Upper teeth, seen in an open mouth. */
float teeth(vec3 p) {
  if (uFeatures.z < 0.2) return 9.0;
  float line = lipLine(min(abs(p.x), 0.12));
  return ell(p - vec3(0.0, line + 0.004, 0.285), vec3(0.1 + uSmile * 0.012, 0.03, 0.055));
}

/** Where hair stops for the face: forehead, temples, in front of the ears. Negative inside the face. */
float faceOpening(vec3 p) { return ell(p - vec3(0.0, -0.13, 0.44), vec3(0.29 * uSkull.x, 0.385, 0.44)); }

/** How much this spot of skin is bearded, 0 to 1. */
float bearded(vec3 at) {
  vec3 p = dropJaw(at);
  float line = -0.17 + 0.2 * smoothstep(0.17, 0.34, abs(p.x));
  float jaw = smoothstep(line + 0.02, line - 0.12, p.y) * smoothstep(-0.18, -0.04, p.z);
  float lips = smoothstep(0.03, 0.0, length((at.xy - vec2(0.0, -0.268 - uFeatures.z * 0.05)) * vec2(0.62, 1.0)) - 0.05 - uFeatures.z * 0.05);
  return jaw * (1.0 - lips);
}

/** Darker drawing on the skin that light alone would not give: eyebrows, lash line, lips, stubble. 1 is bare skin. */
float makeup(vec3 at) {
  vec3 p = dropJaw(at);
  vec3 q = vec3(abs(p.x), p.yz);
  float front = smoothstep(0.1, 0.25, p.z);
  float brow = smoothstep(0.022, 0.008, abs(q.y - 0.102 + (q.x - 0.13) * (q.x - 0.13) * 2.2)) * smoothstep(0.045, 0.07, q.x) * smoothstep(0.245, 0.21, q.x);
  float eye = smoothstep(1.0, 0.72, length((q.xy - vec2(0.142 * uSkull.x, -0.006)) / vec2(0.062, 0.026)));
  float mouth = lipLine(min(q.x, 0.12)) - uFeatures.z * 0.05;
  float lips = smoothstep(1.0, 0.7, length(vec2(at.x, at.y - mouth) / vec2(0.105, 0.045 + uFeatures.z * 0.07)));
  return 1.0 - front * clamp(brow * (0.8 + 0.1 * uAge.z) + eye * (0.75 + 0.2 * uAge.z) + lips * 0.42, 0.0, 0.92);
}

vec2 wearing(vec3 p, vec2 best) {
  vec3 q = vec3(abs(p.x), p.yz);
  float w = uSkull.x;
  if (uWear.z > 0.5) {
    vec3 g = q - vec3(0.15 * w, -0.01, 0.4 - q.x * 0.22);
    float wide = uWear.z < 1.5 ? 0.088 : 0.112, tall = uWear.z < 1.5 ? 0.082 : 0.082;
    vec2 e = abs(g.xy) - vec2(wide, tall) + 0.05;
    float rim = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.05;
    float frame = length(vec2(rim, g.z)) - (uWear.z < 1.5 ? 0.011 : 0.017);
    frame = min(frame, limb(q, vec3(0.0, 0.012, 0.41), vec3(0.075, 0.012, 0.39), 0.011, 0.011));
    frame = min(frame, limb(q, vec3(0.255 * w, 0.01, 0.335), vec3(0.365 * w, 0.0, -0.03), 0.012, 0.012));
    if (uWear.z > 2.5) frame = min(frame, max(rim, abs(g.z) - 0.008));
    best = nearer(best, vec2(frame, BLACK));
  }
  if (uWear.w > 0.5) best = nearer(best, vec2(length(vec2(length(q.yz - vec2(-0.175, -0.03)) - 0.055 * uWear.w, q.x - 0.375 * w)) - 0.011, WHITE));
  if (uWear.y > 0.5) {
    float lip = limb(q, vec3(0.0, -0.205, 0.385), vec3(0.112, -0.238, 0.315), 0.03, 0.016) - noise(p * vec3(40.0, 9.0, 20.0)) * 0.012;
    best = nearer(best, vec2(lip, HAIR));
  }
  return best;
}`;
