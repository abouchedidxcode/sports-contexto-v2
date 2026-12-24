/** The skin of the body: every muscle in a range melted together. Returns the direction away from the body and the distance to it. */
export const FIELD = /* glsl */ `
uniform highp sampler2D uFlesh;
vec4 muscle(int i, vec3 p, out float soft) {
  vec4 a = texelFetch(uFlesh, ivec2(0, i), 0);
  vec4 b = texelFetch(uFlesh, ivec2(1, i), 0);
  vec4 squash = texelFetch(uFlesh, ivec2(2, i), 0);
  vec4 bow = texelFetch(uFlesh, ivec2(3, i), 0);
  vec4 more = texelFetch(uFlesh, ivec2(4, i), 0);
  vec3 line = b.xyz - a.xyz;
  float size = max(dot(line, line), 1e-8);
  vec3 away = p - a.xyz;
  float raw = dot(away, line) / size;
  float t = clamp(raw, 0.0, 1.0);
  vec3 v = away - line * t - bow.xyz * (4.0 * t * (1.0 - t));
  vec3 q = v + squash.xyz * (dot(v, squash.xyz) * squash.w);
  float len = max(length(q), 1e-5);
  float rising = t < more.x ? 1.0 / more.x : -1.0 / (1.0 - more.x);
  float x = t < more.x ? t / more.x : (1.0 - t) / (1.0 - more.x);
  float radius = mix(a.w, b.w, t) + bow.w * x * x * (3.0 - 2.0 * x);
  vec3 g = q / len;
  g += squash.xyz * (dot(g, squash.xyz) * squash.w);
  if (raw > 0.0 && raw < 1.0) {
    float swell = b.w - a.w + bow.w * 6.0 * x * (1.0 - x) * rising;
    g -= line * ((dot(line + bow.xyz * (4.0 - 8.0 * t), g) + swell) / size);
  }
  float steep = max(length(g), 0.35);
  soft = more.y;
  return vec4(g / steep, (len - radius) / steep);
}
void join(inout vec4 body, vec4 next, float soft) {
  if (soft < 0.0) {
    next = -next;
    float h = clamp(0.5 - 0.5 * (body.w - next.w) / -soft, 0.0, 1.0);
    body = vec4(mix(body.xyz, next.xyz, h), mix(body.w, next.w, h) - soft * h * (1.0 - h));
    return;
  }
  float h = clamp(0.5 + 0.5 * (body.w - next.w) / soft, 0.0, 1.0);
  body = vec4(mix(body.xyz, next.xyz, h), mix(body.w, next.w, h) - soft * h * (1.0 - h));
}
/** Ranges are packed as first * 64 + count. What is shared with the rest of the body always melts first, so neighbours agree on the seam. */
void gather(inout vec4 body, vec3 p, float packed) {
  int first = int(packed) / 64;
  int last = first + int(packed) % 64;
  float soft;
  for (int i = first; i < last; i++) { vec4 next = muscle(i, p, soft); join(body, next, soft); }
}
vec4 field(vec3 p, vec3 ranges) {
  vec4 body = vec4(0.0, 1.0, 0.0, 10.0);
  gather(body, p, ranges.y);
  gather(body, p, ranges.z);
  gather(body, p, ranges.x);
  return body;
}
`;
