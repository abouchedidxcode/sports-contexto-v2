/** Distance to the hidden solid and the direction of its skin, from the spindles in `solid/flesh.ts`. */
export const FLESH = /* glsl */ `
uniform highp sampler2D uFlesh;

float spindle(vec3 p, int row, out vec3 g, out vec2 mark) {
  vec4 A = texelFetch(uFlesh, ivec2(0, row), 0);
  vec4 B = texelFetch(uFlesh, ivec2(1, row), 0);
  vec4 C = texelFetch(uFlesh, ivec2(2, row), 0);
  vec4 D = texelFetch(uFlesh, ivec2(3, row), 0);
  vec3 q = p - A.xyz;
  float h = dot(q, B.xyz) * D.x;
  float inside = step(0.0, h) * step(h, 1.0);
  h = clamp(h, 0.0, 1.0);
  q -= B.xyz * h;
  float rising = h < D.y ? 1.0 / D.y : -1.0 / (1.0 - D.y);
  float s = h < D.y ? h * rising : (h - 1.0) * rising;
  float r = mix(A.w, B.w, h) + C.w * s * s * (3.0 - 2.0 * s);
  float slope = B.w - A.w + C.w * 6.0 * s * (1.0 - s) * rising;
  vec3 m = q + C.xyz * dot(q, C.xyz);
  float len = sqrt(dot(q, m) + 1e-9);
  g = m / len - B.xyz * (slope * D.x * inside);
  float steep = length(g);
  g /= steep;
  mark = D.zw;
  return (len - r) / steep;
}

/** Distance to the melted surface. */
float flesh(vec3 p, int first, int count, float k, out vec3 n) {
  float total = 0.0;
  n = vec3(0.0);
  vec3 g; vec2 mark;
  for (int i = first; i < first + count; i++) {
    float d = spindle(p, i, g, mark);
    float w = exp(-k * d);
    total += w;
    n += g * w;
  }
  n = normalize(n + vec3(0.0, 0.0, 1e-6));
  return -log(max(total, 1e-30)) / k;
}
`;
