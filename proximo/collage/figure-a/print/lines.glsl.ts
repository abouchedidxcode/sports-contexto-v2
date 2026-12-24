/**
 * The few lines an illustrator still draws inside the skin: around the kneecap, in the bend and on the point of the elbow, across the knuckles.
 * They swell in the middle, run out thin and leave gaps. `turn` is the way around the limb, -0.5 to 0.5, 0 is the front (on fingers the back of
 * the hand), `along` metres from the joint.
 */
export const BODY_LINES = /* glsl */ `
float tapered(float away, float wide, float mask, float pixel) {
  float w = wide * clamp(mask, 0.0, 1.0);
  return w < pixel * 0.7 ? 0.0 : stroke(away, w, pixel);
}
float kneeLines(float turn, float along, float line, float pixel, float unit) {
  vec2 k = vec2(turn * 9.4, (along / unit - 0.008) / 0.052);
  float ring = (length(k) - 1.0) * 0.042 * unit;
  float low = smoothstep(-0.25, 0.5, k.y) * smoothstep(0.04, 0.5, abs(k.x));
  float high = smoothstep(0.3, 0.75, -k.y) * smoothstep(0.3, 0.75, k.x) * 0.8;
  float ink = tapered(ring, line * 0.95, low + high, pixel);
  /* The edge of the shin bone, one long stroke that fades out. */
  float down = (along / unit - 0.085) / 0.12;
  if (down > 0.0 && down < 1.0) ink = max(ink, tapered((turn * 0.33 + 0.016 - 0.01 * down) * unit, line * 0.5, sin(down * 3.1416) * 0.9, pixel));
  return ink;
}
float elbowLines(float turn, float along, float line, float pixel, float unit) {
  float x = turn * 0.28;
  float ink = tapered(along - 0.004 * unit + x * x * 7.0 * unit, line * 0.55, 1.0 - abs(x) / 0.03, pixel);
  vec2 k = vec2((abs(turn) - 0.5) * 0.28 / 0.021, (along / unit + 0.004) / 0.03);
  float low = smoothstep(0.0, 0.7, k.y) * step(abs(k.x), 1.2);
  return max(ink, tapered((length(k) - 1.0) * 0.024 * unit, line * 0.55, low, pixel));
}
float knuckleLines(float turn, float first, float second, float line, float pixel) {
  float x = abs(turn) / 0.17;
  float curve = x * x * 0.0016;
  return max(tapered(first - curve, line * 0.42, 1.0 - x, pixel), tapered(second - curve, line * 0.36, 1.0 - x, pixel));
}
`;
