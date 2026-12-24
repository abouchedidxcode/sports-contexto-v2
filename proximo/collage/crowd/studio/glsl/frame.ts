/** A body under its clothes, in world units: trunk, arms and hands hung on joints that code works out for every pose. +x is the right of the picture, +z the camera. */
export const FRAME = /* glsl */ `
uniform vec4 uAllJoints[13]; // pelvis, chest, neck, then shoulder elbow wrist twice, then fingers and palm twice
uniform mat3 uChest;         // from the room into the chest
uniform vec4 uBuild;         // width, depth, belly, bust
uniform vec4 uArms;          // thickness, hand size, legs up to the lap, trousers

#define PELVIS uAllJoints[0].xyz
#define CHEST uAllJoints[1].xyz
#define NECK uAllJoints[2].xyz

vec3 toChest(vec3 p) { return uChest * (p - CHEST); }

float trunk(vec3 p) {
  vec3 c = toChest(p);
  vec3 q = vec3(abs(c.x), c.yz);
  float w = uBuild.x, e = uBuild.y, b = uBuild.z;
  float d = ell(c - vec3(0.0, -0.01, 0.0), vec3(0.195 * w, 0.25, 0.132 * e));
  d = smin(d, limb(q, vec3(0.04, 0.112, -0.014), vec3(0.19 * w, 0.095, -0.014), 0.078, 0.072), 0.08);
  d = smin(d, limb(q, vec3(0.04, 0.215, -0.03), vec3(0.165 * w, 0.13, -0.022), 0.036, 0.05), 0.06);
  if (uBuild.w > 0.01) d = smin(d, ell(q - vec3(0.082 * w, -0.035, 0.085 * e), vec3(0.07, 0.066, 0.07) * (0.7 + 0.4 * uBuild.w)), 0.07);
  vec3 middle = mix(PELVIS, CHEST, 0.42);
  d = smin(d, ell(p - middle - vec3(0.0, 0.0, 0.015 + b * 0.05), vec3(0.16 * w + b * 0.07, 0.2, 0.12 * e + b * 0.08)), 0.1);
  return smin(d, ell(p - PELVIS, vec3(0.175 * w + b * 0.04, 0.14, 0.135 * e + b * 0.04)), 0.1);
}

float bareArm(vec3 p, int first) {
  vec3 s = uAllJoints[first].xyz, e = uAllJoints[first + 1].xyz, h = uAllJoints[first + 2].xyz;
  float k = uArms.x;
  float d = smin(length(p - s) - 0.072 * k, limb(p, s, e, 0.056 * k, 0.043 * k), 0.04);
  d = smin(d, length(p - mix(s, e, 0.55)) - 0.053 * k, 0.05);
  return smin(d, smin(limb(p, e, h, 0.044 * k, 0.03), length(p - mix(e, h, 0.3)) - 0.048 * k, 0.05), 0.025);
}

/** Palm, four fingers in two parts each and a thumb. Curl 0 is flat, 1 a fist, 2 a fist with one finger out. */
float hand(vec3 p, int which) {
  int at = 9 + which * 2;
  vec3 wrist = uAllJoints[5 + which * 3].xyz;
  if (length(p - wrist) > 0.34) return length(p - wrist) - 0.24;
  vec3 y = uAllJoints[at].xyz, z = uAllJoints[at + 1].xyz;
  float curl = uAllJoints[at].w, spread = uAllJoints[at + 1].w;
  vec3 x = cross(y, z) * (which == 0 ? 1.0 : -1.0);
  float size = uArms.y;
  vec3 q = vec3(dot(p - wrist, x), dot(p - wrist, y), dot(p - wrist, z)) / size;
  float d = box(q - vec3(0.0, 0.062, 0.0), vec3(0.042, 0.05, 0.019), 0.018);
  d = smin(d, length(q) - 0.029, 0.03);
  for (int i = 0; i < 4; i++) {
    float f = float(i) - 1.5;
    float a = f * (0.05 + spread * 0.17), len = 0.046 - abs(f + 0.4) * 0.004;
    float bend = (curl > 1.5 ? (i == 3 ? 0.0 : 1.0) : curl) * 1.55;
    vec3 knuckle = vec3(f * 0.0215, 0.108 - abs(f) * 0.004, 0.0);
    vec3 way = vec3(sin(a), cos(a) * cos(bend), sin(bend));
    vec3 next = knuckle + way * len;
    float more = bend * 2.1 + 0.12;
    vec3 tip = next + vec3(sin(a) * 0.8, cos(a) * cos(more), sin(more)) * len * 0.95;
    d = smin(d, min(limb(q, knuckle, next, 0.0128, 0.0118), limb(q, next, tip, 0.0118, 0.0098)), 0.008);
  }
  vec3 root = vec3(0.03, 0.028, 0.008);
  vec3 out1 = root + mix(vec3(0.045, 0.034, 0.012), vec3(0.018, 0.045, 0.034), min(curl, 1.0));
  vec3 out2 = out1 + mix(vec3(0.018, 0.036, 0.004), vec3(-0.036, 0.018, 0.012), min(curl, 1.0));
  d = smin(d, min(limb(q, root, out1, 0.018, 0.014), limb(q, out1, out2, 0.014, 0.0115)), 0.014);
  return d * size;
}

/** Thighs of somebody on a bench, or the hips and legs of somebody on their feet. */
float legs(vec3 p) {
  vec3 q = vec3(abs(p.x - PELVIS.x), p.yz);
  float sit = uArms.z;
  vec3 hip = vec3(0.085, PELVIS.y - 0.02, PELVIS.z), knee = mix(vec3(0.1, PELVIS.y - 0.5, 0.02), vec3(0.13, PELVIS.y + 0.0, 0.42), sit);
  return limb(q, hip, knee, 0.098 * uBuild.x, 0.075 * uBuild.x);
}`;
