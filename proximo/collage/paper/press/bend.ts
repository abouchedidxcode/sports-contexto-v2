/** Bending. The piece's origin never moves; the sheet rolls around one axis, so it curls like paper and never stretches. */
export const BEND = /* glsl */ `
uniform vec4 uBend; // curl per unit to the right, curl per unit upwards, twist per unit upwards, middle of the sheet
vec3 bendPaper(vec3 p, inout vec3 n) {
  float turn = uBend.z * p.y;
  float ct = cos(turn), st = sin(turn);
  float across = p.x - uBend.w;
  p = vec3(uBend.w + across * ct + p.z * st, p.y, p.z * ct - across * st);
  n = vec3(n.x * ct + n.z * st, n.y, n.z * ct - n.x * st);
  float k = length(uBend.xy);
  if (k < 1e-5) return p;
  vec2 d = uBend.xy / k;
  float s = dot(p.xy, d);
  vec2 rest = p.xy - d * s;
  float a = k * s;
  float ca = cos(a), sa = sin(a);
  vec3 middle = vec3(rest + d * (sa / k), (1.0 - ca) / k);
  vec3 up = vec3(-d * sa, ca);
  float nd = dot(n.xy, d);
  n = vec3(n.xy - d * nd, 0.0) + vec3(d * ca, sa) * nd + up * n.z;
  return middle + up * p.z;
}`;
