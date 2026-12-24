/** A body under its clothes, in world units: trunk, arms and hands hung on joints that code works out for every pose. +x is the right of the picture, +z the camera. */
export const FRAME = /* glsl */ `
uniform vec4 uAllJoints[13]; // pelvis, chest, neck, then shoulder elbow wrist twice, then fingers and palm twice
uniform mat3 uChest;         // from the room into the chest
uniform vec4 uBuild;         // width, depth, belly, bust
uniform vec4 uArms;          // thickness, hand size, legs (1 on a bench, -1 as the four below say), trousers
uniform vec4 uAllLegs[4];    // knee and ankle twice, for whoever is seen down to the shoes. Last numbers: 1 for white shoes, turn of a foot, trousers (0 long, 1 short, 2 striped, 3 a skirt), turn of the other foot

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

/** A summer dress below the waist, wider and in deeper folds the farther down. Knees push it. */
float skirt(vec3 p) {
  vec3 q = p - vec3(PELVIS.x, 0.0, PELVIS.z);
  float t = clamp((PELVIS.y + 0.02 - p.y) / 0.62, 0.0, 1.0);
  q.xz -= mix(uAllLegs[0].xz, uAllLegs[2].xz, 0.5) * t * 0.8;
  float around = atan(q.x, q.z);
  float r = mix(0.168 * uBuild.x, 0.25 + abs(uAllLegs[2].x - uAllLegs[0].x) * 0.3, t * (0.6 + 0.4 * t)) + sin(around * 7.0 + sin(p.y * 6.0) * 0.7) * 0.026 * t;
  float cloth = (length(q.xz * vec2(1.0, 1.2)) - r) * 0.66;
  for (int i = 0; i < 2; i++) cloth = smin(cloth, limb(p, PELVIS + vec3(i == 0 ? -0.08 : 0.08, 0.0, 0.0), uAllLegs[i * 2].xyz, 0.1, 0.085), 0.12);
  return max(cloth, max(p.y - 0.42, -0.25 - p.y + 0.012 * sin(around * 7.0)));
}
/** Thighs of somebody on a bench, or whole legs: long trousers, or short ones with bare calves and white socks. */
vec2 legs(vec3 p) {
  if (uArms.z > -0.5) {
    vec3 q = vec3(abs(p.x - PELVIS.x), p.yz);
    vec3 hip = vec3(0.085, PELVIS.y - 0.02, PELVIS.z), knee = mix(vec3(0.1, PELVIS.y - 0.5, 0.02), vec3(0.13, PELVIS.y + 0.0, 0.42), uArms.z);
    return vec2(limb(q, hip, knee, 0.098 * uBuild.x, 0.075 * uBuild.x), DARK);
  }
  float seat = ell(p - PELVIS + vec3(0.0, 0.03, 0.0), vec3(0.178 * uBuild.x, 0.13, 0.135 * uBuild.y));
  vec2 best = vec2(seat, DARK);
  for (int i = 0; i < 2; i++) {
    vec3 hip = PELVIS + vec3(i == 0 ? -0.09 : 0.09, 0.0, 0.0) * uBuild.x, knee = uAllLegs[i * 2].xyz, ankle = uAllLegs[i * 2 + 1].xyz;
    vec3 down = normalize(ankle - knee);
    if (uAllLegs[2].w > 2.5) {
      vec3 calf = mix(knee, ankle, 0.32);
      best = nearer(best, vec2(smin(limb(p, knee, ankle, 0.05, 0.031), length(p - calf + vec3(0.0, 0.0, 0.012)) - 0.05, 0.05), SKIN));
      continue;
    }
    float near = smoothstep(0.17, 0.0, length(p - knee)), foot = smoothstep(0.24, 0.0, length(p - ankle));
    float wrinkled = crest(p * vec3(9.0, 4.0, 9.0) + float(i) * 4.0) * 0.013 + crest(p * vec3(6.0, 20.0, 6.0)) * 0.012 * max(near, foot);
    if (uAllLegs[2].w > 0.5 && uAllLegs[2].w < 1.5) {
      vec3 over = normalize(knee - hip);
      float leg = max(limb(p, hip, knee + over * 0.1, 0.112 * uBuild.x, 0.13 * uBuild.x) - wrinkled, dot(p - knee - over * 0.045, over));
      best = vec2(smin(best.x, leg, 0.05), best.x < leg ? best.y : DARK);
      vec3 calf = mix(knee, ankle, 0.3);
      best = nearer(best, vec2(smin(limb(p, mix(knee, ankle, 0.08), ankle, 0.054, 0.036), length(p - calf + vec3(0.0, 0.0, 0.014)) - 0.056, 0.05), SKIN));
      best = nearer(best, vec2(limb(p, mix(knee, ankle, 0.62), ankle, 0.049, 0.043) - 0.0025 * sin(dot(p - ankle, down) * 330.0), WHITE));
      continue;
    }
    float leg = smin(limb(p, hip, knee, 0.112 * uBuild.x, 0.086 * uBuild.x), limb(p, knee, ankle, 0.084 * uBuild.x, 0.08), 0.05) - wrinkled;
    leg = max(leg, dot(p - ankle, down) - 0.012);
    best = vec2(smin(best.x, leg, 0.05), DARK);
  }
  if (uAllLegs[2].w > 2.5) best = nearer(best, vec2(skirt(p), DARK));
  return best;
}
/** Band trousers have a light stripe down the outside. */
float striped(vec3 p) {
  if (uAllLegs[2].w < 1.5 || uAllLegs[2].w > 2.5) return 0.0;
  int i = p.x < PELVIS.x ? 0 : 1;
  vec3 hip = PELVIS + vec3(i == 0 ? -0.09 : 0.09, 0.0, 0.0), knee = uAllLegs[i * 2].xyz, ankle = uAllLegs[i * 2 + 1].xyz;
  vec3 middle = p.y > knee.y ? mix(hip, knee, along(p, hip, knee)) : mix(knee, ankle, along(p, knee, ankle));
  float out_ = (p.x - middle.x) * (i == 0 ? -1.0 : 1.0);
  return smoothstep(0.034, 0.04, out_) * smoothstep(0.076, 0.07, out_);
}
/** Big soft basketball shoes with a white sole. */
vec2 shoes(vec3 p) {
  vec2 best = vec2(9.0, WHITE);
  if (uArms.z > -0.5) return best;
  for (int i = 0; i < 2; i++) {
    vec3 q = p - uAllLegs[i * 2 + 1].xyz;
    q.xz = spin(uAllLegs[i * 2 + 1].w) * q.xz;
    float upper = smin(ell(q - vec3(0.0, -0.035, 0.055), vec3(0.06, 0.052, 0.13)), limb(q, vec3(0.0, 0.035, -0.01), vec3(0.0, -0.03, 0.0), 0.058, 0.058), 0.03);
    upper = max(upper - 0.003 * step(0.0, sin(q.z * 95.0)) * step(0.02, q.z) * step(q.z, 0.12), -0.06 - q.y);
    float sole = max(ell(q - vec3(0.0, -0.05, 0.052), vec3(0.066, 0.075, 0.138)), abs(q.y + 0.074) - 0.018);
    best = nearer(best, nearer(vec2(upper, uAllLegs[0].w > 0.5 ? WHITE : BLACK), vec2(sole, WHITE)));
  }
  return best;
}`;
